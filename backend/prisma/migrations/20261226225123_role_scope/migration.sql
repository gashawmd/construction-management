UPDATE "roles" SET "scope" = 'ORGANIZATION' WHERE "scope" = 'PROJECT';

/*
  Warnings:

  - The values [PROJECT] on the enum `RoleScope` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "RoleScope_new" AS ENUM ('PLATFORM', 'ORGANIZATION');
ALTER TABLE "roles" ALTER COLUMN "scope" TYPE "RoleScope_new" USING ("scope"::text::"RoleScope_new");
ALTER TYPE "RoleScope" RENAME TO "RoleScope_old";
ALTER TYPE "RoleScope_new" RENAME TO "RoleScope";
DROP TYPE "public"."RoleScope_old";
COMMIT;
