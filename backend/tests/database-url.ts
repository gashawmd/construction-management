export const testDatabaseUrl = () =>
  process.env.DATABASE_URL_TEST ?? "postgresql://test:test@localhost:5434/cwpms_test?schema=public";
