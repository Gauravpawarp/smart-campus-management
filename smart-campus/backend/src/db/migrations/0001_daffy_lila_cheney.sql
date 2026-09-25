CREATE TABLE IF NOT EXISTS "institutions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"code" varchar(50) NOT NULL,
	"tagline" text DEFAULT '',
	"logo_url" text DEFAULT '',
	"primary_color" varchar(20) DEFAULT '#2563eb',
	"accent_color" varchar(20) DEFAULT '#1d4ed8',
	"font_family" varchar(100) DEFAULT 'Inter',
	"master_passcode" varchar(255) DEFAULT '',
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "institutions_code_unique" UNIQUE("code")
);
--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "courses" DROP CONSTRAINT IF EXISTS "courses_code_unique";
EXCEPTION WHEN undefined_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "users_email_unique";
EXCEPTION WHEN undefined_object THEN null; END $$;--> statement-breakpoint
ALTER TABLE "ai_embeddings" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "attendance" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "enrollments" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "exam_results" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "fees" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "hostel_allocations" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "hostel_rooms" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "library_books" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "library_issues" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "sections" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "site_config" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "site_config" ADD COLUMN IF NOT EXISTS "institute_code" varchar(50) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "timetables" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "institution_id" uuid;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "ai_embeddings" ADD CONSTRAINT "ai_embeddings_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "attendance" ADD CONSTRAINT "attendance_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "courses" ADD CONSTRAINT "courses_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "exam_results" ADD CONSTRAINT "exam_results_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "fees" ADD CONSTRAINT "fees_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "hostel_allocations" ADD CONSTRAINT "hostel_allocations_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "hostel_rooms" ADD CONSTRAINT "hostel_rooms_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "library_books" ADD CONSTRAINT "library_books_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "library_issues" ADD CONSTRAINT "library_issues_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "sections" ADD CONSTRAINT "sections_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "site_config" ADD CONSTRAINT "site_config_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "timetables" ADD CONSTRAINT "timetables_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "users" ADD CONSTRAINT "users_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;