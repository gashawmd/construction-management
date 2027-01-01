import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";
import { DEFAULT_SETTINGS } from "../src/shared/identity-access/defaultSettings";
import { seedReferenceData } from "../src/shared/identity-access/referenceData";
import { COMPANY_WIDE_ROLES, ROLES } from "../src/shared/identity-access/roles";

// Demo data for development only.
const prisma = new PrismaClient();

async function user(email: string, fullName: string, roleCode: string, organizationId: string | null, passwordHash: string) {
  const role = await prisma.role.findUniqueOrThrow({ where: { code: roleCode } });
  const u = await prisma.user.upsert({
    where: { email },
    update: { fullName },
    create: { email, fullName, organizationId, passwordHash },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: u.id, roleId: role.id } },
    update: {},
    create: { userId: u.id, roleId: role.id },
  });
  return u;
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Demo seed must not run in production");
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 8) throw new Error("Set SEED_PASSWORD (8+ characters) in backend/.env");
  const passwordHash = await argon2.hash(password);

  await seedReferenceData(prisma);
  await user("platform.admin@demo.test", "Platform Admin", "PA", null, passwordHash);

  for (const letter of ["a", "b"]) {
    const id = `00000000-0000-4000-8000-00000000000${letter}`;
    const name = `Demo Contractor ${letter.toUpperCase()}`;
    await prisma.organization.upsert({ where: { id }, update: { name }, create: { id, name, status: "VERIFIED" } });

    const project = await prisma.project.upsert({
      where: { organizationId_code: { organizationId: id, code: "PRJ-001" } },
      update: {},
      create: { organizationId: id, code: "PRJ-001", name: `${name} Demo Project` },
    });

    for (const [code, def] of Object.entries(ROLES)) {
      if (code === "PA") continue;
      const u = await user(`${code.toLowerCase()}.${letter}@demo.test`, `${def.name} ${letter.toUpperCase()}`, code, id, passwordHash);
      if (!COMPANY_WIDE_ROLES.includes(code)) {
        await prisma.projectMember.upsert({
          where: { projectId_userId: { projectId: project.id, userId: u.id } },
          update: {},
          create: { projectId: project.id, userId: u.id, organizationId: id },
        });
      }
    }

    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      await prisma.setting.upsert({
        where: { organizationId_key: { organizationId: id, key } },
        update: {}, // keep values changed by users
        create: { organizationId: id, key, value },
      });
    }
  }
  console.log("Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
