import "dotenv/config";
import { env } from "./config/env";
import { createApp } from "./app";
import { routes } from "./routes";
import { logger } from "./shared/utils/logger";

createApp(routes).listen(env.PORT, () => logger.info(`API running on http://localhost:${env.PORT}`));
