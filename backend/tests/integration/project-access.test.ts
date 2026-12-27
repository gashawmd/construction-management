import { Router } from "express";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { projectGuard } from "../../src/middleware/projectGuard";
import { requirePermission } from "../../src/middleware/requirePermission";
import { prisma } from "../../src/shared/database/prisma";
import type { Permission } from "../../src/shared/identity-access/permissions";
import { ROLES } from "../../src/shared/identity-access/roles";
import { bearer, createOrganization, createUser, resetDatabase } from "../fixtures";

const routes = Router();
for (const key of ["projects.view", "progress.verify"] as Permission[]) {
  routes.get(`/projects/:projectId/${key}`, requirePermission(key), projectGuard, (_req, res) => void res.json({}));
}
const app = createApp(routes);
let orgId: string, first: string, second: string;

beforeEach(async () => {
  await resetDatabase();
  for (const [code, def] of Object.entries(ROLES)) {
    const permissions = def.permissions.map((key) => ({
      permission: { connectOrCreate: { where: { key }, create: { key } } },
    }));
    await prisma.role.create({ data: { code, name: def.name, scope: def.scope, permissions: { create: permissions } } });
  }
  orgId = (await createOrganization("Org A")).id;
  const project = (code: string) => prisma.project.create({ data: { organizationId: orgId, code, name: code } });
  first = (await project("P1")).id;
  second = (await project("P2")).id;
});

async function userWith(...codes: string[]) {
  const user = await createUser(orgId, codes[0]);
  for (const code of codes.slice(1)) {
    const role = await prisma.role.findUniqueOrThrow({ where: { code } });
    await prisma.userRole.create({ data: { userId: user.id, roleId: role.id } });
  }
  return user.id;
}
const join = (userId: string, projectId: string) =>
  prisma.projectMember.create({ data: { projectId, userId, organizationId: orgId } });
const status = async (userId: string, projectId: string, key = "projects.view") =>
  (await request(app).get(`/api/v1/projects/${projectId}/${key}`).set("Authorization", bearer(userId))).status;

describe("project access", () => {
  it("limits PM and SS to their projects", async () => {
    const id = await userWith("PM", "SS");
    await join(id, first);
    expect([await status(id, first), await status(id, second)]).toEqual([200, 403]);
  });

  it("gives no membership when a role is assigned", async () => {
    const id = await userWith("PM");
    expect(await prisma.projectMember.count({ where: { userId: id } })).toBe(0);
    expect(await status(id, first)).toBe(403);
  });

  it.each(["CM", "WC", "PO", "FO"])("lets %s reach any project of the company", async (code) => {
    expect(await status(await userWith(code), second)).toBe(200);
  });

  it("supports several memberships for one user", async () => {
    const id = await userWith("SS");
    await join(id, first);
    await join(id, second);
    expect([await status(id, first), await status(id, second)]).toEqual([200, 200]);
  });

  it("does not widen PM permissions through another role", async () => {
    const id = await userWith("PM", "FO");
    expect(await status(id, second)).toBe(200);
    expect(await status(id, second, "progress.verify")).toBe(403);
  });

  it("ends access when membership is removed", async () => {
    const id = await userWith("PM");
    await join(id, first);
    await prisma.projectMember.deleteMany({ where: { userId: id } });
    expect(await status(id, first)).toBe(403);
  });
});
