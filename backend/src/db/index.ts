import path from "node:path";
import { config as loadEnv } from "dotenv";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const envPath = import.meta.dir.endsWith(`${path.sep}dist`)
  ? path.resolve(import.meta.dir, "../.env")
  : path.resolve(import.meta.dir, "../../.env");
loadEnv({ path: envPath });

const poolConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.DB_HOST ?? "127.0.0.1",
      port: Number(process.env.DB_PORT ?? 5432),
      database: process.env.DB_DATABASE,
      user: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
    };

export const pool = new Pool(poolConfig);

export const db = drizzle(pool, { schema });

export async function checkDbConnection() {
  await db.execute(sql`select 1`);
}
