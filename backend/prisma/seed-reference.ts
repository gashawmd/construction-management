import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { createFirstPlatformAdmin, seedReferenceData } from "../src/shared/identity-access/referenceData";

const prisma = new PrismaClient();

async function main() {
  await seedReferenceData(prisma);
  console.log("Roles and permissions are in place");

  const { PLATFORM_ADMIN_EMAIL: email, PLATFORM_ADMIN_PASSWORD: password } = process.env;
  if (!email || !password) return console.log("No Platform Administrator details given, so none was created");
  const made = await createFirstPlatformAdmin(prisma, email, password);
  console.log(made ? "Platform Administrator created" : "A Platform Administrator already exists");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
