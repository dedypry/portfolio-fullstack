import path from "node:path";
import { config as loadEnv } from "dotenv";

loadEnv({ path: path.resolve(import.meta.dir, "../.env") });

import { app } from "./app";

export { app };

if (import.meta.main) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port);
  console.log(
    `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
  );
}
