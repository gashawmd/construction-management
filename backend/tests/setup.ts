import "dotenv/config";
import { testDatabaseUrl } from "./database-url";

// Tests only ever touch the test database.
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = testDatabaseUrl();
process.env.JWT_ACCESS_SECRET ||= "test-access-secret-0123456789-0123456789";
process.env.JWT_REFRESH_SECRET ||= "test-refresh-secret-0123456789-0123456789";
process.env.CORS_ORIGIN ||= "http://localhost:5173";
