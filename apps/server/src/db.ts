import "dotenv/config";
import { Pool } from "pg";

console.log(
    "Database host:",
    process.env.DATABASE_URL
        ? new URL(process.env.DATABASE_URL).hostname
        : "MISSING"
);

export const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});