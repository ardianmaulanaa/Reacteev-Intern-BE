
ALTER TABLE "users"
ALTER COLUMN "role" DROP DEFAULT;
--> statement-breakpoint

ALTER TABLE "users"
ALTER COLUMN "role" SET DATA TYPE text
USING "role"::text;
--> statement-breakpoint

UPDATE "users"
SET "role" = 'user'
WHERE "role" IN ('student', 'operator');
--> statement-breakpoint

DROP TYPE "public"."user_role";
--> statement-breakpoint

CREATE TYPE "public"."user_role"
AS ENUM ('admin', 'user');
--> statement-breakpoint

ALTER TABLE "users"
ALTER COLUMN "role" SET DATA TYPE "public"."user_role"
USING "role"::"public"."user_role";
--> statement-breakpoint

ALTER TABLE "users"
ALTER COLUMN "role" SET DEFAULT 'user'::"public"."user_role";

