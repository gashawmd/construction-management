import type { Db } from "../database/prisma";
import type { MemberListQuery } from "./member.schemas";

export async function listMembers(
  db: Db,
  organizationId: string,
  projectId: string,
  { search, sort }: MemberListQuery,
  page: { skip: number; take: number },
) {
  const [field, direction] = sort.split(":") as [string, "asc" | "desc"];
  const contains = search ? { contains: search, mode: "insensitive" as const } : undefined;
  const where = {
    organizationId,
    projectId,
    user: contains ? { OR: [{ fullName: contains }, { email: contains }] } : undefined,
  };
  const [rows, total] = await Promise.all([
    db.projectMember.findMany({
      where,
      orderBy: field === "createdAt" ? { createdAt: direction } : { user: { [field]: direction } },
      include: {
        user: { select: { fullName: true, email: true, status: true, roles: { select: { role: { select: { code: true } } } } } },
      },
      ...page,
    }),
    db.projectMember.count({ where }),
  ]);
  const members = rows.map(({ userId, createdAt, responsibilities, user: { roles, ...user } }) => ({
    userId,
    responsibilities,
    ...user,
    roles: roles.map((r) => r.role.code),
    addedAt: createdAt,
  }));
  return [members, total] as const;
}

// Only id and name: this is for choosing a project, not for viewing it.
export async function listProjectOptions(
  db: Db,
  organizationId: string,
  search: string | undefined,
  direction: "asc" | "desc",
  page: { skip: number; take: number },
) {
  const where = { organizationId, name: search ? { contains: search, mode: "insensitive" as const } : undefined };
  return Promise.all([
    db.project.findMany({ where, orderBy: { name: direction }, select: { id: true, name: true }, ...page }),
    db.project.count({ where }),
  ]);
}

// Id, name and roles of active users only: enough to choose a member.
export async function listUserOptions(
  db: Db,
  organizationId: string,
  search: string | undefined,
  page: { skip: number; take: number },
) {
  const where = {
    organizationId,
    status: "ACTIVE" as const,
    fullName: search ? { contains: search, mode: "insensitive" as const } : undefined,
  };
  const [rows, total] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true, roles: { select: { role: { select: { code: true } } } } },
      ...page,
    }),
    db.user.count({ where }),
  ]);
  return [rows.map((u) => ({ id: u.id, fullName: u.fullName, roles: u.roles.map((r) => r.role.code) })), total] as const;
}
