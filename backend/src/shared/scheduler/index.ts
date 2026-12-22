import cron from "node-cron";
import { logger } from "../utils/logger";

// Phase 5 fills this by calling the monitoring service. No business logic here.
async function runDaily() {
  logger.info("Daily job ran (nothing registered yet)");
}

export function startScheduler() {
  cron.schedule("0 6 * * *", () => void runDaily(), { timezone: "Africa/Addis_Ababa" });
}
