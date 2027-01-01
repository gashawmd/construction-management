import type { Prisma } from "@prisma/client";
import type { Db } from "../database/prisma";

export const findOrganization = (db: Db, id: string) => db.organization.findUnique({ where: { id } });

export const updateOrganization = (db: Db, id: string, data: Prisma.OrganizationUpdateInput) =>
  db.organization.update({ where: { id }, data });

// Count is 0 if the organization is no longer waiting for a decision.
export const decideOrganization = (db: Db, id: string, data: Prisma.OrganizationUpdateManyMutationInput) =>
  db.organization.updateMany({ where: { id, status: { in: ["PENDING", "INFORMATION_REQUESTED"] } }, data });

export const listOrganizations = (
  db: Db,
  where: Prisma.OrganizationWhereInput,
  orderBy: Prisma.OrganizationOrderByWithRelationInput,
  page: { skip: number; take: number },
) => Promise.all([db.organization.findMany({ where, orderBy, ...page }), db.organization.count({ where })]);

// Changes only an organization that was asked for information.
export const resubmitOrganization = (db: Db, id: string) =>
  db.organization.updateMany({ where: { id, status: "INFORMATION_REQUESTED" }, data: { status: "PENDING" } });
