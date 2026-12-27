import { recordAudit } from "../audit/auditRecorder";
import type { Db } from "../database/prisma";
import { Errors } from "../errors/AppError";

export type AddMemberInput = {
  organizationId: string;
  projectId: string;
  userId: string;
  actorId: string;
  requestId?: string;
};

// Contract for other modules. Pass a transaction client so the audit row commits with the change.
export async function addMember(db: Db, input: AddMemberInput): Promise<void> {
  const { organizationId, projectId, userId, actorId, requestId } = input;
  const project = await db.project.findFirst({ where: { id: projectId, organizationId }, select: { id: true } });
  if (!project) throw Errors.notFound("Project");
  const user = await db.user.findFirst({ where: { id: userId, organizationId }, select: { status: true } });
  if (!user) throw Errors.notFound("User");
  if (user.status !== "ACTIVE") throw Errors.validation({ userId: "This account is not active" });

  await db.projectMember.create({ data: { projectId, userId, organizationId } }); // duplicate gives 409
  await recordAudit(db, {
    organizationId,
    userId: actorId,
    action: "project.member.add",
    entityType: "Project",
    entityId: projectId,
    after: { userId },
    requestId,
  });
}
