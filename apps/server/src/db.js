import "dotenv/config";
import pg from "pg";

const { Pool } = pg;
export const pool = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL }) : null;

export async function checkDatabase() {
  if (!pool) throw new Error("DATABASE_URL is not configured");
  await pool.query("SELECT 1");
}
