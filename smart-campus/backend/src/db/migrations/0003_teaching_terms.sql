ALTER TABLE "sections" ADD COLUMN "starts_on" date;--> statement-breakpoint
ALTER TABLE "sections" ADD COLUMN "ends_on" date;--> statement-breakpoint
CREATE UNIQUE INDEX "users_student_badge" ON "users" USING btree ("institution_id",coalesce("rfid_card_id","student_id")) WHERE "users"."role"='student';