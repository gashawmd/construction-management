import { Router } from "express";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { projectGuard } from "../../src/middleware/projectGuard";
import { requirePermission } from "../../src/middleware/requirePermission";
import { routes } from "../../src/routes";
import { prisma } from "../../src/shared/database/prisma";
import { ROLES } from "../../src/shared/identity-access/roles";
import { bearer, createOrganization, createUser, resetDatabase } from "../fixtures";

const extra = Router();
extra.use(routes);
extra.get("/projects/:projectId/ping", requirePermission("projects.view"), projectGuard, (_req, res) => void res.json({}));
const app = createApp(extra);

let orgA: string, project: string, otherProject: string, foreignProject: string;
let admin: string, worker: string, foreigner: string;

beforeEach(async () => {
  await resetDatabase();
  for (const [code, def] of Object.entries(ROLES)) {
    const permissions = def.permissions.map((key) => ({
      permission: { connectOrCreate: { where: { key }, create: { key } } },
    }));
    await prisma.role.create({ data: { code, name: def.name, scope: def.scope, permissions: { create: permissions } } });
  }
  orgA = (await createOrganization("Org A")).id;
  const orgB = (await createOrganization("Org B")).id;
  const make = async (organizationId: string, code: string) =>
    (await prisma.project.create({ data: { organizationId, code, name: code } })).id;
  project = await make(orgA, "P1");
  otherProject = await make(orgA, "P2");
  foreignProject = await make(orgB, "P3");
  admin = (await createUser(orgA, "OA")).id;
  worker = (await createUser(orgA, "PM")).id;
  foreigner = (await createUser(orgB, "PM")).id;
});

const members = (method: "get" | "post" | "delete", projectId = project, user = admin) =>
  request(app)[method](`/api/v1/projects/${projectId}/members`).set("Authorization", bearer(user));
const add = (userId: string, projectId = project) => members("post", projectId).send({ userId });
const remove = (userId: string) => members("delete").query({ userId });
const ping = async (userId: string) =>
  (await request(app).get(`/api/v1/projects/${project}/ping`).set("Authorization", bearer(userId))).status;

describe("project members", () => {
  it("adds a member who then has access", async () => {
    expect(await ping(worker)).toBe(403);
    expect((await add(worker)).status).toBe(201);
    expect(await ping(worker)).toBe(200);
  });

  it("refuses duplicates", async () => {
    await add(worker);
    expect((await add(worker)).status).toBe(409);
  });

  it("refuses users of another organization and inactive users", async () => {
    expect((await add(foreigner)).status).toBe(404);
    await prisma.user.update({ where: { id: worker }, data: { status: "INACTIVE" } });
    expect((await add(worker)).status).toBe(422);
  });

  it("hides projects of another organization", async () => {
    expect((await members("get", foreignProject)).status).toBe(404);
    expect((await add(worker, foreignProject)).status).toBe(404);
  });

  it("ends access as soon as a member is removed", async () => {
    await add(worker);
    expect((await remove(worker)).status).toBe(200);
    expect(await ping(worker)).toBe(403);
    expect((await remove(worker)).status).toBe(404);
  });

  it("is limited to the Organization Administrator", async () => {
    const manager = (await createUser(orgA, "CM")).id;
    expect((await members("get", project, manager)).status).toBe(403);
    expect((await members("post", project, worker).send({ userId: worker })).status).toBe(403);
  });

  it("supports several projects, lists and audits", async () => {
    await add(worker);
    await add(worker, otherProject);
    const list = await members("get").query({ search: "test.local" });
    expect(list.body.meta.total).toBe(1);
    expect(list.body.data[0].roles).toEqual(["PM"]);
    expect(await prisma.auditLog.count({ where: { action: "project.member.add" } })).toBe(2);
  });
});

describe("project selector", () => {
  const options = (user: string, query = {}) =>
    request(app).get("/api/v1/project-options").query(query).set("Authorization", bearer(user));

  it("returns only id and name of the company's projects", async () => {
    expect((await options(admin)).body.data).toEqual([{ id: project, name: "P1" }, { id: otherProject, name: "P2" }]);
    expect((await options(admin, { search: "p2" })).body.meta.total).toBe(1);
  });

  it("needs membership permission and opens no project", async () => {
    expect((await options((await createUser(orgA, "CM")).id)).status).toBe(403);
    expect(await ping(admin)).toBe(403);
  });

  it("gives no permission through membership alone", async () => {
    const plain = (await createUser(orgA, "NONE")).id;
    expect((await add(plain)).status).toBe(201);
    expect(await ping(plain)).toBe(403);
  });
});
