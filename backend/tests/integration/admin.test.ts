import argon2 from "argon2";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { routes } from "../../src/routes";
import { prisma } from "../../src/shared/database/prisma";
import { ROLES } from "../../src/shared/identity-access/roles";
import { bearer, createOrganization, createUser, resetDatabase } from "../fixtures";

const app = createApp(routes);
let orgA: string, adminA: string, adminB: string, pm: string, platform: string;

beforeEach(async () => {
  await resetDatabase();
  for (const [code, def] of Object.entries(ROLES)) {
    const permissions = def.permissions.map((key) => ({
      permission: { connectOrCreate: { where: { key }, create: { key } } },
    }));
    await prisma.role.create({ data: { code, name: def.name, scope: def.scope, permissions: { create: permissions } } });
  }
  orgA = (await createOrganization("Org A")).id;
  adminA = (await createUser(orgA, "OA")).id;
  adminB = (await createUser((await createOrganization("Org B")).id, "OA")).id;
  pm = (await createUser(orgA, "PM")).id;
  platform = (await createUser(orgA, "PA")).id;
  await prisma.user.update({ where: { id: platform }, data: { organizationId: null } });
});

const get = (path: string, user = adminA) => request(app).get(`/api/v1${path}`).set("Authorization", bearer(user));
const put = (body: object, user = adminA) =>
  request(app).put("/api/v1/settings").set("Authorization", bearer(user)).send(body);

describe("settings", () => {
  it("shows and changes its own settings, with audit", async () => {
    expect((await get("/settings")).body.data["reminder.days"]).toBe(3);
    expect((await put({ "reminder.days": 5 })).body.data["reminder.days"]).toBe(5);
    expect((await get("/settings", adminB)).body.data["reminder.days"]).toBe(3);
    expect(await prisma.auditLog.count({ where: { action: "settings.update" } })).toBe(1);
    expect((await get("/settings", pm)).status).toBe(403);
  });

  it("refuses invalid values", async () => {
    for (const body of [{ "auth.lockMinutes": 0 }, { "made.up": 1 }, { "reminder.days": "3" }, {}]) {
      expect((await put(body)).status).toBe(422);
    }
  });

  it("applies a new login limit at the next attempt", async () => {
    const user = await prisma.user.update({
      where: { id: pm },
      data: { passwordHash: await argon2.hash("Correct-pass-1") },
    });
    await put({ "auth.maxFailedLogins": 2 });
    const wrong = () => request(app).post("/api/v1/auth/login").send({ email: user.email, password: "wrong" });
    expect((await wrong()).status).toBe(401);
    expect((await wrong()).status).toBe(423);
  });

  it("keeps platform settings separate", async () => {
    expect(Object.keys((await get("/settings", platform)).body.data))
      .toEqual(["auth.maxFailedLogins", "auth.lockMinutes"]);
    expect((await put({ "reminder.days": 5 }, platform)).status).toBe(422);
    expect((await put({ "auth.maxFailedLogins": 3 }, platform)).status).toBe(200);
    expect((await get("/settings")).body.data["auth.maxFailedLogins"]).toBe(5);
  });
});

describe("audit log (TC-09)", () => {
  it("filters the log and shows record history within scope", async () => {
    await prisma.organization.update({ where: { id: orgA }, data: { status: "PENDING" } });
    await request(app).post(`/api/v1/organizations/${orgA}/verification`)
      .set("Authorization", bearer(platform)).send({ decision: "VERIFIED" });

    const log = await get(`/audit-logs?action=organization.verification&userId=${platform}`);
    expect(log.body.meta.total).toBe(1);
    expect(log.body.data[0]).toMatchObject({ userName: "PA", action: "organization.verification" });
    expect(log.body.data[0].createdAt).toBeDefined();
    expect((await get("/audit-logs?from=2000-01-01&to=2000-01-02")).body.meta.total).toBe(0);
    expect((await get("/audit-logs", platform)).body.meta.total).toBe(1);
    expect((await get(`/records/Organization/${orgA}/history`)).body.meta.total).toBe(1);
    expect((await get(`/records/Organization/${orgA}/history`, adminB)).status).toBe(404);
    expect((await get("/audit-logs", pm)).status).toBe(403);
  });
});

describe("approved default settings", () => {
  it("has the shortage window, delayed threshold and break", async () => {
    expect((await get("/settings")).body.data).toMatchObject({
      "shortage.windowDays": 14, "variance.delayed": -20, "attendance.breakHours": 1,
    });
  });
});

describe("settings isolation", () => {
  it("never lets an organization change platform or other organization values", async () => {
    expect((await put({ "auth.maxFailedLogins": 2 })).status).toBe(200);
    expect((await get("/settings", platform)).body.data["auth.maxFailedLogins"]).toBe(5);
    expect((await get("/settings", adminB)).body.data["auth.maxFailedLogins"]).toBe(5);
    expect((await put({ organizationId: "other", "reminder.days": 5 })).status).toBe(422);
  });
});
