import type { ProjectResponsibility } from "@prisma/client";
import { recordAudit, type AuditEntry } from "../audit/auditRecorder";
import type { Db } from "../database/prisma";
import { Errors } from "../errors/AppError";
import { notify } from "../notifications/notificationService";
import { lockOrganization } from "./user.repository";

type Target = { organizationId: string; projectId: string; userId: string; actorId: string; requestId?: string };
export type AddMemberInput = Target & { responsibilities?: ProjectResponsibility[] };
export type RemoveMemberInput = Target & { responsibility?: ProjectResponsibility };

const MANAGER = "PROJECT_MANAGER";

const audit = (db: Db, t: Target, action: string, change: Pick<AuditEntry, "before" | "after">) =>
  recordAudit(db, {
    organizationId: t.organizationId,
    userId: t.actorId,
    action,
    entityType: "Project",
    entityId: t.projectId,
    requestId: t.requestId,
    ...change,
  });

// Membership changes of one organization wait for each other.
async function findProject(db: Db, { organizationId, projectId }: Target) {
  await lockOrganization(db, organizationId);
  const project = await db.project.findFirst({
    where: { id: projectId, organizationId },
    select: { name: true, status: true },
  });
  if (!project) throw Errors.notFound("Project");
  return project;
}

// Contract for other modules. Always pass a transaction client.
export async function addMember(db: Db, input: AddMemberInput): Promise<void> {
  const { organizationId, projectId, userId } = input;
  const project = await findProject(db, input);
  const user = await db.user.findFirst({
    where: { id: userId, organizationId },
    select: { status: true, roles: { select: { role: { select: { code: true } } } } },
  });
  if (!user) throw Errors.notFound("User");
  if (user.status !== "ACTIVE") throw Errors.validation({ userId: "This account is not active" });

  const existing = await db.projectMember.findUnique({ where: { projectId_userId: { projectId, userId } } });
  const current = existing?.responsibilities ?? [];
  const added = [...new Set(input.responsibilities ?? [])].filter((r) => !current.includes(r));
  if (existing && added.length === 0) throw Errors.conflict("This user is already assigned to the project");

  if (added.includes(MANAGER)) {
    if (!user.roles.some((r) => r.role.code === "PM")) {
      throw Errors.validation({ responsibilities: "The Project Manager must hold the Project Manager role" });
    }
    // Naming a new manager replaces the previous one, who stays a member.
    const previous = await db.projectMember.findFirst({ where: { projectId, responsibilities: { has: MANAGER } } });
    if (previous) {
      await db.projectMember.update({
        where: { projectId_userId: { projectId, userId: previous.userId } },
        data: { responsibilities: previous.responsibilities.filter((r) => r !== MANAGER) },
      });
      await audit(db, input, "project.manager.replace", { before: { userId: previous.userId }, after: { userId } });
    }
  }

  const responsibilities = [...current, ...added];
  await db.projectMember.upsert({
    where: { projectId_userId: { projectId, userId } },
    create: { projectId, userId, organizationId, responsibilities },
    update: { responsibilities },
  });
  await audit(db, input, existing ? "project.member.update" : "project.member.add", {
    after: { userId, responsibilities },
  });
  if (!existing) {
    await notify(db, {
      organizationId,
      userId,
      type: "project.assigned",
      title: "Assigned to a project",
      message: `You were assigned to ${project.name}.`,
      link: `/projects/${projectId}`,
    });
  }
}

// Removes one responsibility, or the whole membership when none is given.
export async function removeMember(db: Db, input: RemoveMemberInput): Promise<void> {
  const { organizationId, projectId, userId, responsibility } = input;
  const project = await findProject(db, input);
  const member = await db.projectMember.findFirst({ where: { organizationId, projectId, userId } });
  if (!member || (responsibility && !member.responsibilities.includes(responsibility))) {
    throw Errors.notFound("Member");
  }
  const losesManager = member.responsibilities.includes(MANAGER) && (!responsibility || responsibility === MANAGER);
  if (losesManager && project.status === "IN_PROGRESS") {
    throw Errors.conflict("Assign a replacement Project Manager first");
  }

  const where = { projectId_userId: { projectId, userId } };
  if (responsibility) {
    await db.projectMember.update({
      where,
      data: { responsibilities: member.responsibilities.filter((r) => r !== responsibility) },
    });
  } else {
    await db.projectMember.delete({ where });
  }
  await audit(db, input, responsibility ? "project.member.update" : "project.member.remove", {
    before: { userId, responsibilities: member.responsibilities },
  });
}

// Contract for the projects module: call inside the transaction that sets a project to IN_PROGRESS.
export async function assertProjectHasManager(db: Db, organizationId: string, projectId: string) {
  await lockOrganization(db, organizationId);
  const count = await db.projectMember.count({
    where: {
      organizationId,
      projectId,
      responsibilities: { has: MANAGER },
      user: { organizationId, status: "ACTIVE", roles: { some: { role: { code: "PM" } } } },
    },
  });
  if (count === 0) throw Errors.conflict("Assign a Project Manager before starting the project");
}

export async function assertNotActiveManager(db: Db, userId: string) {
  const count = await db.projectMember.count({
    where: { userId, responsibilities: { has: MANAGER }, project: { status: "IN_PROGRESS" } },
  });
  if (count > 0) throw Errors.conflict("This user manages a project in progress. Assign a replacement first");
}
