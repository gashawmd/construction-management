import type { Prisma } from "@prisma/client";
import type { Db } from "../database/prisma";

type Page = { skip: number; take: number };

// Never select passwordHash.
const userSelect = {
  id: true,
  email: true,
  username: true,
  mustChangePassword: true,
  fullName: true,
  status: true,
  createdAt: true,
  roles: { select: { role: { select: { code: true } } } },
} satisfies Prisma.UserSelect;

type Row = Prisma.UserGetPayload<{ select: typeof userSelect }>;
const toView = ({ roles, ...user }: Row) => ({ ...user, roles: roles.map((r) => r.role.code).sort() });

export async function findUser(db: Db, organizationId: string, id: string) {
  const user = await db.user.findFirst({ where: { id, organizationId }, select: userSelect });
  return user ? toView(user) : null;
}

export async function listUsers(
  db: Db,
  where: Prisma.UserWhereInput,
  orderBy: Prisma.UserOrderByWithRelationInput,
  page: Page,
) {
  const [rows, total] = await Promise.all([
    db.user.findMany({ where, orderBy, select: userSelect, ...page }),
    db.user.count({ where }),
  ]);
  return [rows.map(toView), total] as const;
}

export const listRoles = (
  db: Db,
  where: Prisma.RoleWhereInput,
  orderBy: Prisma.RoleOrderByWithRelationInput,
  page: Page,
) => Promise.all([db.role.findMany({ where, orderBy, ...page, select: { code: true, name: true, scope: true } }), db.role.count({ where })]);

export const findRoleIds = (db: Db, codes: string[]) =>
  db.role.findMany({ where: { code: { in: codes } }, select: { id: true } });

// Makes changes to administrators of one organization wait for each other.
export const lockOrganization = (db: Db, organizationId: string) =>
  db.$queryRaw`SELECT id FROM "Organization" WHERE id = ${organizationId} FOR UPDATE`;

export const countOtherActiveAdmins = (db: Db, organizationId: string, userId: string) =>
  db.user.count({
    where: { organizationId, id: { not: userId }, status: "ACTIVE", roles: { some: { role: { code: "OA" } } } },
  });
