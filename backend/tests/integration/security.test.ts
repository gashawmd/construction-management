import { Router } from "express";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { createApp } from "../../src/app";
import { projectGuard } from "../../src/middleware/projectGuard";
import { requirePermission } from "../../src/middleware/requirePermission";
import { validate } from "../../src/middleware/validate";
import { recordAudit } from "../../src/shared/audit/auditRecorder";
import { prisma } from "../../src/shared/database/prisma";
import { bearer, createOrganization, createUser, resetDatabase } from "../fixtures";

const routes = Router();
routes.post(
  "/projects/:projectId/ping",
  requirePermission("projects.view"),
  projectGuard,
  validate({ body: z.object({ note: z.string().min(1) }) }),
  (_req, res) => void res.json({ data: "pong" }),
);
const api = request(createApp(routes));

let url: string;
let member: string, outsider: string, noPermission: string, otherOrg: string, finance: string;

beforeAll(async () => {
  await resetDatabase();
  const a = await createOrganization("A");
  const b = await createOrganization("B");
  const project = await prisma.project.create({ data: { organizationId: a.id, code: "P1", name: "P1" } });
  url = `/api/v1/projects/${project.id}/ping`;

  const m = await createUser(a.id, "PM", ["projects.view"]);
  await prisma.projectMember.create({ data: { projectId: project.id, userId: m.id, organizationId: a.id } });
  member = bearer(m.id);
  outsider = bearer((await createUser(a.id, "PM")).id);
  noPermission = bearer((await createUser(a.id, "NONE")).id);
  otherOrg = bearer((await createUser(b.id, "PM")).id);
  finance = bearer((await createUser(a.id, "FO", ["projects.view"], "ORGANIZATION")).id);
});

afterAll(() => prisma.$disconnect());

const call = (token?: string, body: object = { note: "hi" }) => {
  const req = api.post(url);
  return (token ? req.set("Authorization", token) : req).send(body);
};

describe("security pipeline", () => {
  it("401 without a token", async () => expect((await call()).status).toBe(401));
  it("403 without the permission", async () => expect((await call(noPermission)).status).toBe(403));
  it("404 for another organization", async () => expect((await call(otherOrg)).status).toBe(404));
  it("403 for an unassigned project", async () => expect((await call(outsider)).status).toBe(403));
  it("422 with field errors", async () => {
    const res = await call(member, {});
    expect(res.status).toBe(422);
    expect(res.body.error.fields.note).toBeTruthy();
  });
  it("200 for a project member", async () => expect((await call(member)).status).toBe(200));
  it("200 for an organization-level role", async () => expect((await call(finance)).status).toBe(200));
});

describe("audit log", () => {
  it("cannot be deleted", async () => {
    const row = await recordAudit(prisma, {
      organizationId: null, userId: null, action: "test", entityType: "Test", entityId: "1",
    });
    await expect(prisma.auditLog.delete({ where: { id: row.id } })).rejects.toThrow(/append-only/);
  });
});

describe("audit log entries (TC-09)", () => {
  it("cannot be edited", async () => {
    const row = await recordAudit(prisma, {
      organizationId: null, userId: null, action: "test", entityType: "Test", entityId: "2",
    });
    await expect(prisma.auditLog.update({ where: { id: row.id }, data: { action: "changed" } }))
      .rejects.toThrow(/append-only/);
  });
});
