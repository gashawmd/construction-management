import "dotenv/config";
import { execSync } from "node:child_process";
import { testDatabaseUrl } from "./database-url";

export default function () {
  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: testDatabaseUrl() },
  });
}
