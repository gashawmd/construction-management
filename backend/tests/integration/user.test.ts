import argon2 from "argon2";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { routes } from "../../src/routes";
import { prisma } from "../../src/shared/database/prisma";
import { ROLES } from "../../src/shared/identity-access/roles";
import { bearer, createOrganization, createUser, resetDatabase } from "../fixtures";

const app = createApp(routes);
const password = "Strong-pass-1";
let orgA: string, admin: string, outsider: string;

beforeEach(async () => {
  await resetDatabase();
  for (const [code, def] of Object.entries(ROLES)) {
    const permissions = def.permissions.map((key) => ({
      permission: { connectOrCreate: { where: { key }, create: { key } } },
    }));
    await prisma.role.create({ data: { code, name: def.name, scope: def.scope, permissions: { create: permissions } } });
  }
  orgA = (await createOrganization("Org A")).id;
  admin = (await createUser(orgA, "OA", [], "ORGANIZATION")).id;
  outsider = (await createUser((await createOrganization("Org B")).id, "PM")).id;
});

const call = (method: "get" | "post" | "patch", path: string, user = admin) =>
  request(app)[method](`/api/v1${path}`).set("Authorization", bearer(user));
// Creates the user, then gives a known password as if the temporary one was already changed.
const add = async (email: string, roles: string[]) => {
  const res = await call("post", "/users").send({ fullName: "Test Person", email, roles });
  if (res.status === 201) {
    await prisma.user.update({
      where: { id: res.body.data.id },
      data: { passwordHash: await argon2.hash(password), mustChangePassword: false },
    });
  }
  return res;
};
const change = (id: string, body: object) => call("post", `/users/${id}/roles`).send(body);
const login = (email: string) => request(app).post("/api/v1/auth/login").send({ email, password });
const cookiesOf = (res: request.Response) => res.headers["set-cookie"] as unknown as string[];

describe("users and roles", () => {
  it("allows one, several, shared or no roles", async () => {
    const first = await add("a@test.local", ["PO", "FO"]);
    expect(first.status).toBe(201);
    expect(first.body.data.roles).toEqual(["FO", "PO"]);
    expect(first.body.data.passwordHash).toBeUndefined();
    expect((await add("b@test.local", ["PO"])).status).toBe(201);
    expect((await add("c@test.local", [])).status).toBe(201);
  });

  it("adds and removes single roles and updates permissions", async () => {
    const id = (await add("a@test.local", ["PO"])).body.data.id;
    const permissions = async () => (await call("get", "/me", id)).body.data.permissions as string[];
    expect((await change(id, { add: ["FO"] })).body.data.roles).toEqual(["FO", "PO"]);
    expect(await permissions()).toEqual(expect.arrayContaining(["expenses.manage", "purchase.create"]));
    expect((await change(id, { remove: ["FO"] })).body.data.roles).toEqual(["PO"]);
    expect(await permissions()).not.toContain("expenses.manage");
    expect(await permissions()).toContain("purchase.create");
  });

  it("uses one login for all roles", async () => {
    await add("a@test.local", ["PM", "SS", "WC"]);
    const res = await login("a@test.local");
    const me = await request(app).get("/api/v1/me").set("Cookie", cookiesOf(res));
    expect(me.body.data.roles).toHaveLength(3);
  });

  it("never assigns the Platform Administrator role", async () => {
    expect((await add("a@test.local", ["PA"])).status).toBe(422);
    expect((await change(admin, { add: ["PA"] })).status).toBe(422);
  });

  it("lists and searches only its own organization", async () => {
    await add("finance@test.local", ["FO"]);
    expect((await call("get", "/users")).body.meta.total).toBe(2);
    expect((await call("get", "/users?search=FINANCE")).body.meta.total).toBe(1);
    expect((await call("get", "/users?role=OA")).body.meta.total).toBe(1);
  });

  it("404 for a user of another organization", async () => {
    expect((await call("patch", `/users/${outsider}`).send({ status: "INACTIVE" })).status).toBe(404);
    expect((await change(outsider, { add: ["FO"] })).status).toBe(404);
  });

  it("deactivates and reactivates without reviving old sessions", async () => {
    const id = (await add("a@test.local", ["PM"])).body.data.id;
    const old = cookiesOf(await login("a@test.local"));
    const me = () => request(app).get("/api/v1/me").set("Cookie", old);
    await call("patch", `/users/${id}`).send({ status: "INACTIVE" });
    expect((await me()).status).toBe(401);
    expect((await login("a@test.local")).status).toBe(401);
    await call("patch", `/users/${id}`).send({ status: "ACTIVE" });
    expect((await me()).status).toBe(401);
    expect((await login("a@test.local")).status).toBe(200);
  });

  it("needs users.manage, refuses duplicates, lists seven roles and audits", async () => {
    const pm = (await add("a@test.local", ["PM"])).body.data.id;
    expect((await call("get", "/users", pm)).status).toBe(403);
    expect((await call("get", "/roles", pm)).status).toBe(403);
    expect((await add("a@test.local", ["PM"])).status).toBe(409);
    const roles = await call("get", "/roles");
    expect(roles.body.meta.total).toBe(7);
    expect(await prisma.auditLog.count({ where: { action: "user.create" } })).toBe(1);
  });
});

describe("last active Organization Administrator", () => {
  const deactivate = (id: string) => call("patch", `/users/${id}`).send({ status: "INACTIVE" });

  it("cannot lose the role or be deactivated", async () => {
    const second = (await add("second@test.local", ["OA"])).body.data.id;
    await deactivate(second); // an inactive administrator does not count
    expect((await deactivate(admin)).status).toBe(409);
    expect((await change(admin, { remove: ["OA"] })).status).toBe(409);
    expect(await prisma.userRole.count({ where: { userId: admin } })).toBe(1);
  });

  it("can when another active administrator exists", async () => {
    await add("second@test.local", ["OA"]);
    expect((await change(admin, { remove: ["OA"] })).status).toBe(200);
  });

  it("keeps one when two act at the same moment", async () => {
    const second = (await add("second@test.local", ["OA"])).body.data.id;
    await Promise.all([
      change(second, { remove: ["OA"] }),
      call("post", `/users/${admin}/roles`, second).send({ remove: ["OA"] }),
    ]);
    const left = await prisma.userRole.count({ where: { role: { code: "OA" }, user: { organizationId: orgA } } });
    expect(left).toBeGreaterThanOrEqual(1);
  });
});
