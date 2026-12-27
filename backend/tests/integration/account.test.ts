import argon2 from "argon2";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app";
import { routes } from "../../src/routes";
import { prisma } from "../../src/shared/database/prisma";
import { sendPasswordResetLink } from "../../src/shared/identity-access/mailer";
import { createOrganization, createUser, resetDatabase } from "../fixtures";

vi.mock("../../src/shared/identity-access/mailer", () => ({ sendPasswordResetLink: vi.fn() }));

const app = createApp(routes);
const oldPassword = "Old-password-1";
const newPassword = "New-password-2";
let userId: string, email: string;

beforeEach(async () => {
  vi.clearAllMocks();
  await resetDatabase();
  const user = await createUser((await createOrganization("Org A")).id, "PM");
  userId = user.id;
  email = user.email;
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await argon2.hash(oldPassword) } });
});

const reset = (body: object) => request(app).post("/api/v1/auth/password-reset").send(body);
const login = (password: string) => request(app).post("/api/v1/auth/login").send({ email, password });
const sentToken = () => new URL(vi.mocked(sendPasswordResetLink).mock.calls[0][1]).searchParams.get("token")!;

describe("password reset", () => {
  it("gives the same reply for known and unknown emails", async () => {
    const known = await reset({ email });
    const unknown = await reset({ email: "nobody@test.local" });
    expect(known.body).toEqual(unknown.body);
    expect(sendPasswordResetLink).toHaveBeenCalledTimes(1);
  });

  it("stores only a hash and works once", async () => {
    await reset({ email });
    const token = sentToken();
    const saved = await prisma.passwordResetToken.findFirstOrThrow({ where: { userId } });
    expect(saved.tokenHash).not.toBe(token);
    expect((await reset({ token, password: newPassword })).status).toBe(200);
    expect((await login(oldPassword)).status).toBe(401);
    expect((await login(newPassword)).status).toBe(200);
    expect((await reset({ token, password: "Another-pass-3" })).status).toBe(422);
  });

  it("refuses an expired link", async () => {
    await reset({ email });
    await prisma.passwordResetToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await reset({ token: sentToken(), password: newPassword })).status).toBe(422);
  });

  it("refuses a short password", async () => {
    expect((await reset({ token: "x", password: "short" })).status).toBe(422);
  });
});

describe("PATCH /me", () => {
  it("needs the right current password and ends old sessions", async () => {
    const cookie = (await login(oldPassword)).headers["set-cookie"] as unknown as string[];
    const patch = (body: object) => request(app).patch("/api/v1/me").set("Cookie", cookie).send(body);

    expect((await patch({ currentPassword: "wrong", newPassword })).status).toBe(422);
    expect((await patch({ currentPassword: oldPassword, newPassword })).status).toBe(200);
    expect((await request(app).post("/api/v1/auth/refresh").set("Cookie", cookie)).status).toBe(401);
    expect((await login(newPassword)).status).toBe(200);
  });
});

// The rate limit is per IP and would block this file's many requests.
vi.mock("../../src/shared/identity-access/rateLimits", () => ({
  limiter: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

describe("after a password reset or change", () => {
  const session = async () => (await login(oldPassword)).headers["set-cookie"] as unknown as string[];
  const me = (cookie: string[]) => request(app).get("/api/v1/me").set("Cookie", cookie);

  it("reset ends existing access tokens", async () => {
    const cookie = await session();
    await reset({ email });
    await reset({ token: sentToken(), password: newPassword });
    expect((await me(cookie)).status).toBe(401);
  });

  it("change ends the current access token at once", async () => {
    const cookie = await session();
    await request(app).patch("/api/v1/me").set("Cookie", cookie)
      .send({ currentPassword: oldPassword, newPassword });
    expect((await me(cookie)).status).toBe(401);
  });

  it("reset clears a temporary lock", async () => {
    for (let i = 0; i < 5; i++) await login("wrong");
    expect((await login(oldPassword)).status).toBe(423);
    await reset({ email });
    await reset({ token: sentToken(), password: newPassword });
    expect((await login(newPassword)).status).toBe(200);
  });

  it("reset does not reactivate a deactivated account", async () => {
    await reset({ email });
    await prisma.user.update({ where: { id: userId }, data: { status: "INACTIVE" } });
    expect((await reset({ token: sentToken(), password: newPassword })).status).toBe(422);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.status).toBe("INACTIVE");
  });
});
