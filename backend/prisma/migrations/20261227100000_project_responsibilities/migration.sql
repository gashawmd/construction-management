CREATE TYPE "ProjectResponsibility" AS ENUM ('PROJECT_MANAGER', 'SITE_SUPERVISOR');

ALTER TABLE "project_members" ADD COLUMN "responsibilities" "ProjectResponsibility"[] DEFAULT ARRAY[]::"ProjectResponsibility"[];

-- At most one designated Project Manager per project.
CREATE UNIQUE INDEX "project_members_one_manager" ON "project_members"("projectId")
WHERE 'PROJECT_MANAGER' = ANY("responsibilities");
