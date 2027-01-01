import argon2 from "argon2";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { routes } from "../../src/routes";
import { prisma } from "../../src/shared/database/prisma";
import { bearer, createOrganization, createUser, resetDatabase } from "../fixtures";

const app = createApp(routes);
const ADMIN_PASSWORD = "Admin-pass-1";
let orgA: string, admin: string, otherAdmin: string, worker: string;

beforeEach(async () => {
  await resetDatabase();
  orgA = (await createOrganization("Org A")).id;
  admin = (await createUser(orgA, "OA", ["users.manage"])).id;
  await prisma.user.update({ where: { id: admin }, data: { passwordHash: await argon2.hash(ADMIN_PASSWORD) } });
  otherAdmin = (await createUser((await createOrganization("Org B")).id, "OA")).id;
  worker = (await createUser(orgA, "SS")).id;
});

const post = (path: string, body: object, user = admin) =>
  request(app).post(`/api/v1${path}`).set("Authorization", bearer(user)).send(body);
const reset = (id: string, user = admin, body: object = { identityCheck: "ID_CARD", adminPassword: ADMIN_PASSWORD }) =>
  post(`/users/${id}/temporary-password`, body, user);
const login = (identifier: string, password: string) =>
  request(app).post("/api/v1/auth/login").send({ identifier, password });
const addEmployee = () => post("/users", { fullName: "Employee", username: "EMP-001", roles: ["SS"] });

describe("username login and temporary passwords", () => {
  it("forces a new password before anything else", async () => {
    const created = await addEmployee();
    expect(created.status).toBe(201);
    const temporary = created.body.data.temporaryPassword;
    const agent = request.agent(app);
    expect((await agent.post("/api/v1/auth/login").send({ identifier: "emp-001", password: temporary })).status).toBe(200);
    expect((await agent.get("/api/v1/users")).body.error.code).toBe("PASSWORD_CHANGE_REQUIRED");
    expect((await agent.get("/api/v1/me")).body.data.mustChangePassword).toBe(true);
    expect((await agent.patch("/api/v1/me").send({ fullName: "X" })).status).toBe(422);
    expect((await agent.patch("/api/v1/me").send({ currentPassword: temporary, newPassword: temporary })).status).toBe(422);
    expect((await agent.patch("/api/v1/me").send({ currentPassword: temporary, newPassword: "My-own-pass-1" })).status).toBe(200);
    expect((await login("emp-001", temporary)).status).toBe(401);
    expect((await login("emp-001", "My-own-pass-1")).status).toBe(200);
  });

  it("expires after 24 hours", async () => {
    const { id, temporaryPassword, temporaryPasswordExpiresAt } = (await addEmployee()).body.data;
    const hours = (new Date(temporaryPasswordExpiresAt).getTime() - Date.now()) / 3_600_000;
    expect(Math.round(hours)).toBe(24);
    await prisma.user.update({ where: { id }, data: { tempPasswordExpiresAt: new Date(Date.now() - 1000) } });
    expect((await login("emp-001", temporaryPassword)).body.error.code).toBe("TEMPORARY_PASSWORD_EXPIRED");
  });

  it("needs a username or an email, and the username must be free", async () => {
    expect((await post("/users", { fullName: "None", roles: [] })).status).toBe(422);
    await addEmployee();
    expect((await addEmployee()).status).toBe(409);
  });
});

describe("administrator reset", () => {
  it("ends sessions, clears the lock and audits without the password", async () => {
    await prisma.user.update({ where: { id: worker }, data: { lockedUntil: new Date(Date.now() + 60_000) } });
    const res = await reset(worker);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    expect((await request(app).get("/api/v1/me").set("Authorization", bearer(worker))).status).toBe(401);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: worker } });
    expect(user).toMatchObject({ mustChangePassword: true, lockedUntil: null });
    const log = await prisma.auditLog.findMany({ where: { action: "user.password.temporary" } });
    expect(log).toHaveLength(1);
    expect(JSON.stringify(log)).not.toContain(res.body.data.temporaryPassword);
  });

  it("refuses other companies, self, wrong password, no identity check and other roles", async () => {
    expect((await reset(otherAdmin)).status).toBe(404);
    expect((await reset(admin)).status).toBe(403);
    expect((await reset(worker, admin, { identityCheck: "ID_CARD", adminPassword: "wrong" })).status).toBe(422);
    expect((await reset(worker, admin, { adminPassword: ADMIN_PASSWORD })).status).toBe(422);
    expect((await reset(admin, worker)).status).toBe(403);
    await prisma.user.update({ where: { id: worker }, data: { status: "INACTIVE" } });
    expect((await reset(worker)).status).toBe(409);
  });
});
