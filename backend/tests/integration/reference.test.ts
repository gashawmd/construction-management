import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../../src/shared/database/prisma";
import { createFirstPlatformAdmin, seedReferenceData } from "../../src/shared/identity-access/referenceData";
import { resetDatabase } from "../fixtures";

beforeEach(async () => {
  await resetDatabase();
  await seedReferenceData(prisma);
});

describe("production reference data", () => {
  it("creates eight roles, no demo data, and can run again", async () => {
    await seedReferenceData(prisma);
    expect(await prisma.role.count()).toBe(8);
    expect([await prisma.user.count(), await prisma.organization.count()]).toEqual([0, 0]);
  });

  it("creates only one Platform Administrator", async () => {
    expect(await createFirstPlatformAdmin(prisma, "Admin@Example.com", "Strong-pass-1")).toBe(true);
    expect(await createFirstPlatformAdmin(prisma, "other@example.com", "Strong-pass-1")).toBe(false);
    expect((await prisma.user.findMany()).map((u) => u.email)).toEqual(["admin@example.com"]);
  });

  it("refuses a short password", async () => {
    await expect(createFirstPlatformAdmin(prisma, "admin@example.com", "short")).rejects.toThrow();
    expect(await prisma.user.count()).toBe(0);
  });
});
