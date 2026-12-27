import argon2 from "argon2";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { routes } from "../../src/routes";
import { prisma } from "../../src/shared/database/prisma";
import { createOrganization, createUser, resetDatabase } from "../fixtures";

const app = createApp(routes);
const password = "Correct-pass-1";
let userId: string, email: string, organizationId: string;

beforeEach(async () => {
  await resetDatabase();
  organizationId = (await createOrganization("Org A")).id;
  const user = await createUser(organizationId, "PM");
  userId = user.id;
  email = user.email;
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await argon2.hash(password) } });
});

const login = (pass = password, mail = email) =>
  request(app).post("/api/v1/auth/login").send({ email: mail, password: pass });
const cookies = (res: request.Response) => res.headers["set-cookie"] as unknown as string[];

describe("authentication", () => {
  it("logs in with HTTP-only cookies and reads /me", async () => {
    const res = await login();
    expect(res.status).toBe(200);
    expect(cookies(res).every((c) => c.includes("HttpOnly"))).toBe(true);
    const me = await request(app).get("/api/v1/me").set("Cookie", cookies(res));
    expect(me.body.data.email).toBe(email);
  });

  it("401 on /me without a token", async () => {
    expect((await request(app).get("/api/v1/me")).status).toBe(401);
  });

  it("gives the same message for a wrong password and an unknown email", async () => {
    const wrong = await login("nope");
    const unknown = await login("nope", "nobody@test.local");
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  it("locks on the 5th failure and unlocks after the lock ends", async () => {
    for (let i = 0; i < 4; i++) expect((await login("nope")).status).toBe(401);
    expect((await login("nope")).status).toBe(423);
    expect((await login()).status).toBe(423);
    await prisma.user.update({ where: { id: userId }, data: { lockedUntil: new Date(Date.now() - 1000) } });
    expect((await login()).status).toBe(200);
  });

  it("uses the limit from Settings", async () => {
    await prisma.setting.create({ data: { organizationId, key: "auth.maxFailedLogins", value: 2 } });
    expect((await login("nope")).status).toBe(401);
    expect((await login("nope")).status).toBe(423);
  });

  it("refuses an inactive account", async () => {
    await prisma.user.update({ where: { id: userId }, data: { status: "INACTIVE" } });
    expect((await login()).status).toBe(401);
  });

  it("rotates the refresh token and revokes it on logout", async () => {
    const first = cookies(await login());
    const second = await request(app).post("/api/v1/auth/refresh").set("Cookie", first);
    expect(second.status).toBe(200);
    expect((await request(app).post("/api/v1/auth/refresh").set("Cookie", first)).status).toBe(401);
    await request(app).post("/api/v1/auth/logout").set("Cookie", cookies(second));
    expect((await request(app).post("/api/v1/auth/refresh").set("Cookie", cookies(second))).status).toBe(401);
  });
});
