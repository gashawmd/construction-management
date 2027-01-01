import { Router } from "express";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app";
import { routes } from "../../src/routes";
import { prisma } from "../../src/shared/database/prisma";
import { bearer, createOrganization, createUser, resetDatabase } from "../fixtures";

vi.mock("../../src/shared/identity-access/rateLimits", () => ({
  limiter: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

const extra = Router();
extra.use(routes);
extra.get("/business", (_req, res) => void res.json({}));
const app = createApp(extra);

let orgA: string, orgB: string, adminA: string, platform: string;

beforeEach(async () => {
  await resetDatabase();
  orgA = (await createOrganization("Org A")).id;
  orgB = (await createOrganization("Org B")).id;
  adminA = (await createUser(orgA, "OA", ["organization.profile.manage"], "ORGANIZATION")).id;
  platform = (await createUser(orgA, "PA", ["platform.organizations.verify"])).id;
  await prisma.user.update({ where: { id: platform }, data: { organizationId: null } });
});

const form = {
  name: "New Builders", location: "Bahir Dar", phone: "0911000000", email: "office@new.test",
  admin: { fullName: "First Admin", email: "first@new.test", password: "Strong-pass-1" },
};
const register = (body: object = form) => request(app).post("/api/v1/organizations").send(body);
const get = (path: string, user: string) => request(app).get(`/api/v1${path}`).set("Authorization", bearer(user));
const decide = (id: string, user: string, body: object) =>
  request(app).post(`/api/v1/organizations/${id}/verification`).set("Authorization", bearer(user)).send(body);
const setStatus = (status: "PENDING" | "REJECTED" | "INFORMATION_REQUESTED" | "SUSPENDED") =>
  prisma.organization.update({ where: { id: orgA }, data: { status } });

describe("organizations", () => {
  it("registers a pending organization with its administrator and settings", async () => {
    const res = await register();
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("PENDING");
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: form.admin.email }, include: { roles: { include: { role: true } } },
    });
    expect(user.roles.map((r) => r.role.code)).toEqual(["OA"]);
    expect(await prisma.setting.count({ where: { organizationId: res.body.data.id } })).toBe(10);
  });

  it("refuses a duplicate email without leaving an organization behind", async () => {
    await register();
    expect((await register()).status).toBe(409);
    expect(await prisma.organization.count({ where: { name: form.name } })).toBe(1);
  });

  it("422 for missing details", async () => {
    expect((await register({ name: "X" })).status).toBe(422);
  });

  it.each(["PENDING", "REJECTED", "INFORMATION_REQUESTED", "SUSPENDED"] as const)(
    "blocks business use when %s but shows the status", async (status) => {
      await setStatus(status);
      expect((await get("/business", adminA)).status).toBe(403);
      expect((await get("/me", adminA)).status).toBe(200);
      expect((await get(`/organizations/${orgA}`, adminA)).body.data.status).toBe(status);
    });

  it("lets only the Platform Administrator verify, once", async () => {
    await setStatus("PENDING");
    expect((await decide(orgA, adminA, { decision: "VERIFIED" })).status).toBe(403);
    expect((await decide(orgA, platform, { decision: "REJECTED" })).status).toBe(422);
    expect((await decide(orgA, platform, { decision: "VERIFIED" })).status).toBe(200);
    expect((await get("/business", adminA)).status).toBe(200);
    expect((await decide(orgA, platform, { decision: "VERIFIED" })).status).toBe(409);
    expect(await prisma.auditLog.count({ where: { action: "organization.verification" } })).toBe(1);
  });

  it("hides other organizations and protects the status", async () => {
    const patch = (id: string, body: object) =>
      request(app).patch(`/api/v1/organizations/${id}`).set("Authorization", bearer(adminA)).send(body);
    expect((await get(`/organizations/${orgB}`, adminA)).status).toBe(404);
    expect((await patch(orgB, { name: "Taken" })).status).toBe(404);
    expect((await patch(orgA, { status: "VERIFIED" })).status).toBe(422);
    expect((await patch(orgA, { phone: "0922000000" })).status).toBe(200);
  });
});

describe("organization list and resubmission", () => {
  it("lists with status filter and pages, for the Platform Administrator only", async () => {
    await setStatus("PENDING");
    const pending = await get("/organizations?status=PENDING", platform);
    expect(pending.body.data.map((o: { id: string }) => o.id)).toEqual([orgA]);
    const page = await get("/organizations?pageSize=1", platform);
    expect(page.body.meta).toMatchObject({ total: 2, totalPages: 2 });
    expect((await get("/organizations?status=WRONG", platform)).status).toBe(422);
    await setStatus("SUSPENDED");
    expect((await get("/organizations", adminA)).status).toBe(403);
    expect((await get("/organizations", (await createUser(orgB, "PM")).id)).status).toBe(403);
  });

  it("returns to Pending after an update, never straight to Verified", async () => {
    await setStatus("INFORMATION_REQUESTED");
    const res = await request(app).patch(`/api/v1/organizations/${orgA}`)
      .set("Authorization", bearer(adminA)).send({ phone: "0933000000" });
    expect(res.body.data.status).toBe("PENDING");
    expect((await get("/business", adminA)).status).toBe(403);
    expect((await decide(orgA, platform, { decision: "VERIFIED" })).status).toBe(200);
  });
});

describe("organization profile permission", () => {
  it("is not granted by settings.manage", async () => {
    const other = (await createUser(orgA, "SETTINGS_ONLY", ["settings.manage"], "ORGANIZATION")).id;
    const res = await request(app).patch(`/api/v1/organizations/${orgA}`)
      .set("Authorization", bearer(other)).send({ phone: "0944000000" });
    expect(res.status).toBe(403);
  });
});

describe("verification outcomes (TC-04)", () => {
  it.each(["REJECTED", "INFORMATION_REQUESTED"])("records %s with its reason", async (decision) => {
    await setStatus("PENDING");
    const missing = await decide(orgA, platform, { decision });
    expect(missing.status).toBe(422);
    const field = Object.keys(missing.body.error.fields)[0];
    expect((await decide(orgA, platform, { decision, [field]: "Licence is unreadable" })).status).toBe(200);
    const organization = await prisma.organization.findUniqueOrThrow({ where: { id: orgA } });
    expect(organization).toMatchObject({ status: decision, statusReason: "Licence is unreadable" });
  });
});
