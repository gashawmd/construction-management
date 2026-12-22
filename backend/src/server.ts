import "dotenv/config";
import { env } from "./config/env";
import app from "./app";

const port = env.PORT;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
