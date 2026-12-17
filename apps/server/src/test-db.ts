import { pool } from "./db";

async function testConnection() {
    try {
        const result = await pool.query("SELECT * FROM daily_events;");
        console.log("Database connected!");
console.log("Rows:", result.rows);
console.log("Number of events:", result.rowCount);
    } catch (error) {
        console.error("Database connection failed", error);
    } finally {
        await pool.end();
    }
}

testConnection();