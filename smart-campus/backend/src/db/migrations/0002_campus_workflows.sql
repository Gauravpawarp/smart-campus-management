DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_available_extensions WHERE name = 'vector') THEN
    CREATE EXTENSION IF NOT EXISTS vector;
  END IF;
END $$;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pgcrypto;
--> statement-breakpoint
-- Only assign pre-tenant records when their institution is unambiguous.
UPDATE site_config c SET institution_id=i.id FROM institutions i
WHERE c.institution_id IS NULL AND upper(c.institute_code)=i.code;
--> statement-breakpoint
-- The original singleton used id 'default' and an empty campus code.
UPDATE site_config c SET institution_id=i.id FROM institutions i
WHERE c.institution_id IS NULL AND c.id='default' AND trim(c.institute_code)=''
  AND i.code='DEFAULT' AND i.name=c.system_name
  AND NOT EXISTS (SELECT FROM site_config s WHERE s.institution_id=i.id);
--> statement-breakpoint
DO $$
DECLARE tbl text; missing boolean; owner_id uuid;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['users','courses','sections','enrollments','timetables','exam_results','attendance',
    'fees','hostel_rooms','hostel_allocations','library_books','library_issues','ai_embeddings','site_config']
  LOOP
    EXECUTE format('SELECT EXISTS (SELECT FROM %I WHERE institution_id IS NULL)',tbl) INTO missing;
    IF missing THEN
      IF (SELECT count(*) FROM institutions) > 1 THEN
        RAISE EXCEPTION 'Assign institution_id to legacy rows in % before rerunning this migration',tbl;
      END IF;
      IF NOT EXISTS (SELECT FROM institutions) THEN
        INSERT INTO institutions(code,name) VALUES ('DEFAULT','Smart Campus');
      END IF;
      SELECT id INTO owner_id FROM institutions;
      EXECUTE format('UPDATE %I SET institution_id=$1 WHERE institution_id IS NULL',tbl) USING owner_id;
    END IF;
  END LOOP;
END $$;
--> statement-breakpoint
UPDATE site_config c SET institute_code=i.code FROM institutions i WHERE c.institution_id=i.id;
--> statement-breakpoint
-- Each legacy row is a whole document. Keep equally titled documents independent when reindexing.
UPDATE ai_embeddings a SET source_id = a.id::text WHERE a.source_id IS NULL OR EXISTS (
  SELECT FROM ai_embeddings b WHERE b.id<>a.id AND b.institution_id=a.institution_id AND b.source_module=a.source_module AND b.source_id=a.source_id
);
--> statement-breakpoint
-- The old API allowed foreign IDs from another institution. Refuse ambiguous ownership before serving those joins.
DO $$
DECLARE rel record; mismatch boolean;
BEGIN
  FOR rel IN SELECT * FROM (VALUES
    ('sections','course_id','courses'),('sections','faculty_id','users'),
    ('enrollments','student_id','users'),('enrollments','section_id','sections'),('timetables','section_id','sections'),
    ('exam_results','student_id','users'),('exam_results','course_id','courses'),('attendance','student_id','users'),
    ('attendance','section_id','sections'),('attendance','recorded_by','users'),('fees','student_id','users'),
    ('hostel_allocations','student_id','users'),('hostel_allocations','room_id','hostel_rooms'),
    ('library_issues','student_id','users'),('library_issues','book_id','library_books')) AS r(child,field,parent)
  LOOP
    EXECUTE format('SELECT EXISTS(SELECT FROM %I c JOIN %I p ON c.%I=p.id WHERE c.institution_id<>p.institution_id)',
      rel.child,rel.parent,rel.field) INTO mismatch;
    IF mismatch THEN RAISE EXCEPTION 'Resolve conflicting tenant ownership in %.% before retrying',rel.child,rel.field; END IF;
  END LOOP;
END $$;
--> statement-breakpoint
UPDATE site_config SET master_passcode=crypt(master_passcode,gen_salt('bf',10))
WHERE master_passcode <> '' AND master_passcode !~ '^\$2[aby]\$[0-9]{2}\$.{53}$';
--> statement-breakpoint
UPDATE institutions SET master_passcode=crypt(master_passcode,gen_salt('bf',10))
WHERE coalesce(master_passcode,'') <> '' AND master_passcode !~ '^\$2[aby]\$[0-9]{2}\$.{53}$';
--> statement-breakpoint
UPDATE hostel_rooms r SET occupied_count=greatest(occupied_count,(SELECT count(*) FROM hostel_allocations a WHERE a.room_id=r.id));
--> statement-breakpoint
UPDATE library_books b SET available_copies=least(available_copies,total_copies-(SELECT count(*) FROM library_issues i WHERE i.book_id=b.id AND i.returned_at IS NULL));
--> statement-breakpoint
ALTER TABLE "ai_embeddings" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_extension WHERE extname = 'vector') THEN
    EXECUTE 'ALTER TABLE ai_embeddings ALTER COLUMN embedding TYPE vector(1536) USING NULL::vector(1536)';
  END IF;
END $$;
--> statement-breakpoint
ALTER TABLE "attendance" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "enrollments" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "exam_results" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "fees" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "hostel_allocations" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "hostel_rooms" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "library_books" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "library_issues" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "sections" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "site_config" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "timetables" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "institution_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "ai_embeddings" ADD COLUMN "chunk_index" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "attendance" ADD COLUMN "timetable_id" uuid;--> statement-breakpoint
ALTER TABLE "exam_results" ADD COLUMN "section_id" uuid;--> statement-breakpoint
ALTER TABLE "site_config" ADD COLUMN "academic_policy" jsonb;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "rfid_card_id" varchar(80);--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_timetable_id_timetables_id_fk" FOREIGN KEY ("timetable_id") REFERENCES "public"."timetables"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exam_results" ADD CONSTRAINT "exam_results_section_id_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."sections"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
WITH matched AS (
  SELECT a.id, min(t.id::text)::uuid AS slot FROM attendance a JOIN timetables t ON t.section_id=a.section_id
    AND upper(t.day_of_week)=upper(trim(to_char(a.date,'Day'))) GROUP BY a.id HAVING count(*)=1
) UPDATE attendance a SET timetable_id=m.slot FROM matched m WHERE a.id=m.id;
--> statement-breakpoint
WITH matched AS (
  SELECT r.id,min(s.id::text)::uuid AS section FROM exam_results r JOIN sections s ON s.course_id=r.course_id
    JOIN enrollments e ON e.section_id=s.id AND e.student_id=r.student_id GROUP BY r.id HAVING count(*)=1
) UPDATE exam_results r SET section_id=m.section FROM matched m WHERE r.id=m.id;
--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_student_slot_date" ON "attendance" USING btree ("student_id","timetable_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "courses_tenant_code" ON "courses" USING btree ("institution_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "enrollment_student_section" ON "enrollments" USING btree ("student_id","section_id");--> statement-breakpoint
CREATE UNIQUE INDEX "results_student_section_exam" ON "exam_results" USING btree ("student_id","section_id","exam_name");--> statement-breakpoint
CREATE UNIQUE INDEX "fees_provider_payment" ON "fees" USING btree ("razorpay_payment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "fees_provider_order" ON "fees" USING btree ("razorpay_order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "hostel_one_room_per_student" ON "hostel_allocations" USING btree ("student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "hostel_tenant_room" ON "hostel_rooms" USING btree ("institution_id","block","room_number");--> statement-breakpoint
CREATE UNIQUE INDEX "site_config_per_institution" ON "site_config" USING btree ("institution_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_tenant_email" ON "users" USING btree ("institution_id",lower("email"));--> statement-breakpoint
CREATE UNIQUE INDEX "users_tenant_roll" ON "users" USING btree ("institution_id","student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_tenant_card" ON "users" USING btree ("institution_id","rfid_card_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_one_admin" ON "users" USING btree ("institution_id") WHERE "users"."role" = 'admin';--> statement-breakpoint
ALTER TABLE "hostel_rooms" ADD CONSTRAINT "hostel_occupancy_valid" CHECK ("hostel_rooms"."capacity" > 0 and "hostel_rooms"."occupied_count" between 0 and "hostel_rooms"."capacity");--> statement-breakpoint
ALTER TABLE "library_books" ADD CONSTRAINT "library_stock_valid" CHECK ("library_books"."total_copies" >= 0 and "library_books"."available_copies" between 0 and "library_books"."total_copies");
