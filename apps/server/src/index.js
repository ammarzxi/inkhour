import "dotenv/config";
import express from "express";
import cors from "cors";
import problems from "./routes/problems.js";
import { checkDatabase, pool } from "./db.js";

const app = express();
const port = Number(process.env.PORT || 3001);
app.use(cors({ origin: process.env.WEB_ORIGIN || "http://localhost:3000" }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", async (_req, res) => {
  try {
    await checkDatabase();
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(503).json({ status: "degraded", database: "unavailable" });
  }
});

app.use("/api/problems", problems);
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Something went wrong while processing the request." });
});

const server = app.listen(port, () => console.log("ProblemFetcher API listening on port " + port));
async function shutdown() {
  server.close();
  if (pool) await pool.end();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
