import { Router } from "express";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { projectGuard } from "../../src/middleware/projectGuard";
import { requirePermission } from "../../src/middleware/requirePermission";
import { routes } from "../../src/routes";
import { assertProjectHasManager } from "../../src/shared/identity-access/memberService";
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

  it("is limited to the Organization Administrator and Contractor Manager", async () => {
    const manager = (await createUser(orgA, "CM")).id;
    expect((await members("get", project, manager)).status).toBe(200);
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
    expect((await options((await createUser(orgA, "PO")).id)).status).toBe(403);
    expect(await ping(admin)).toBe(403);
  });

  it("gives no permission through membership alone", async () => {
    const plain = (await createUser(orgA, "NONE")).id;
    expect((await add(plain)).status).toBe(201);
    expect(await ping(plain)).toBe(403);
  });
});

describe("project responsibilities", () => {
  const assign = (userId: string, ...responsibilities: string[]) =>
    members("post").send({ userId, responsibilities });
  const managers = () =>
    prisma.projectMember.findMany({ where: { projectId: project, responsibilities: { has: "PROJECT_MANAGER" } } });
  const start = () => prisma.project.update({ where: { id: project }, data: { status: "IN_PROGRESS" } });

  it("keeps one membership without duplicates and notifies once", async () => {
    await assign(worker, "SITE_SUPERVISOR");
    expect((await assign(worker, "SITE_SUPERVISOR", "PROJECT_MANAGER")).status).toBe(201);
    expect((await assign(worker, "PROJECT_MANAGER")).status).toBe(409);
    const rows = await prisma.projectMember.findMany({ where: { userId: worker } });
    expect(rows.map((r) => r.responsibilities)).toEqual([["SITE_SUPERVISOR", "PROJECT_MANAGER"]]);
    expect(await prisma.notification.count({ where: { userId: worker } })).toBe(1);
  });

  it("has one manager, who holds the Project Manager role", async () => {
    const next = (await createUser(orgA, "PM")).id;
    await assign(worker, "PROJECT_MANAGER");
    await assign(next, "PROJECT_MANAGER");
    expect((await managers()).map((m) => m.userId)).toEqual([next]);
    expect((await assign((await createUser(orgA, "SS")).id, "PROJECT_MANAGER")).status).toBe(422);
  });

  it("allows a start only with a valid manager", async () => {
    const check = () => prisma.$transaction((tx) => assertProjectHasManager(tx, orgA, project));
    await expect(check()).rejects.toMatchObject({ status: 409 });
    await assign(worker, "PROJECT_MANAGER", "SITE_SUPERVISOR");
    await expect(check()).resolves.toBeUndefined();
    await prisma.user.update({ where: { id: worker }, data: { status: "INACTIVE" } });
    await expect(check()).rejects.toMatchObject({ status: 409 });
  });

  it("keeps a manager on a project in progress", async () => {
    await assign(worker, "PROJECT_MANAGER");
    await start();
    expect((await remove(worker)).status).toBe(409);
    const patch = await request(app).patch(`/api/v1/users/${worker}`)
      .set("Authorization", bearer(admin)).send({ status: "INACTIVE" });
    expect(patch.status).toBe(409);
    const roles = await request(app).post(`/api/v1/users/${worker}/roles`)
      .set("Authorization", bearer(admin)).send({ remove: ["PM"] });
    expect(roles.status).toBe(409);
    await assign((await createUser(orgA, "PM")).id, "PROJECT_MANAGER");
    expect((await remove(worker)).status).toBe(200);
  });
});

describe("user selector", () => {
  const options = (user: string) =>
    request(app).get("/api/v1/user-options").set("Authorization", bearer(user));

  it("returns only id, name and roles of active company users", async () => {
    await prisma.user.update({ where: { id: worker }, data: { status: "INACTIVE" } });
    const res = await options(admin);
    expect(res.body.data).toEqual([{ id: admin, fullName: "OA", roles: ["OA"] }]);
  });

  it("works for the Contractor Manager without opening user management", async () => {
    const manager = (await createUser(orgA, "CM")).id;
    expect((await options(manager)).status).toBe(200);
    expect((await request(app).get("/api/v1/users").set("Authorization", bearer(manager))).status).toBe(403);
    expect((await options(worker)).status).toBe(403);
  });
});

describe("fixed roles", () => {
  it("offers no way to create a role or edit its permissions", async () => {
    for (const [method, path] of [["post", "/roles"], ["patch", "/roles/x"], ["put", "/roles/x/permissions"]] as const) {
      const res = await request(app)[method](`/api/v1${path}`).set("Authorization", bearer(admin)).send({});
      expect(res.status).toBe(404);
    }
  });
});
