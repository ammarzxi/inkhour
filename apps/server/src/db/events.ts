import { pool } from "../db";

export async function getCurrentEvent() {
    const result = await pool.query("SELECT * FROM daily_events WHERE status = $1", ["active"]);

    return result.rows[0] ?? null;
};
