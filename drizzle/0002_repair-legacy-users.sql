-- Forward repair for legacy users tables, including databases where 0000/0001
-- are already recorded. Preserve existing IDs, sequences and legacy data.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typname = 'user_role'
  ) THEN
    CREATE TYPE "public"."user_role" AS ENUM ('admin', 'operator', 'student');
  END IF;
END $$;
--> statement-breakpoint
ALTER TABLE "public"."users"
  ADD COLUMN IF NOT EXISTS "public_id" uuid DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS "email" varchar(255),
  ADD COLUMN IF NOT EXISTS "password_hash" varchar(255),
  ADD COLUMN IF NOT EXISTS "role" "public"."user_role" DEFAULT 'student',
  ADD COLUMN IF NOT EXISTS "created_at" timestamp DEFAULT now(),
  ADD COLUMN IF NOT EXISTS "updated_at" timestamp DEFAULT now(),
  ADD COLUMN IF NOT EXISTS "nim" varchar(20),
  ADD COLUMN IF NOT EXISTS "age" integer;
--> statement-breakpoint
-- Also handle columns left nullable by a previous manual/partial upgrade.
UPDATE "public"."users" SET "public_id" = gen_random_uuid() WHERE "public_id" IS NULL;
--> statement-breakpoint
UPDATE "public"."users" SET "role" = 'student' WHERE "role" IS NULL;
--> statement-breakpoint
UPDATE "public"."users" SET "created_at" = now() WHERE "created_at" IS NULL;
--> statement-breakpoint
UPDATE "public"."users" SET "updated_at" = now() WHERE "updated_at" IS NULL;
--> statement-breakpoint
ALTER TABLE "public"."users"
  ALTER COLUMN "public_id" SET DEFAULT gen_random_uuid(),
  ALTER COLUMN "public_id" SET NOT NULL,
  ALTER COLUMN "role" SET DEFAULT 'student',
  ALTER COLUMN "role" SET NOT NULL,
  ALTER COLUMN "created_at" SET DEFAULT now(),
  ALTER COLUMN "created_at" SET NOT NULL,
  ALTER COLUMN "updated_at" SET DEFAULT now(),
  ALTER COLUMN "updated_at" SET NOT NULL,
  ALTER COLUMN "email" DROP NOT NULL,
  ALTER COLUMN "password_hash" DROP NOT NULL,
  ALTER COLUMN "nim" DROP NOT NULL,
  ALTER COLUMN "age" DROP NOT NULL;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.users'::regclass AND conname = 'users_public_id_unique'
  ) THEN
    ALTER TABLE "public"."users" ADD CONSTRAINT "users_public_id_unique" UNIQUE ("public_id");
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.users'::regclass AND conname = 'users_email_unique'
  ) THEN
    ALTER TABLE "public"."users" ADD CONSTRAINT "users_email_unique" UNIQUE ("email");
  END IF;
END $$;
