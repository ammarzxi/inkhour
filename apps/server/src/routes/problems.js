import { Router } from "express";
import { pool } from "../db.js";
import { collectDiscussions } from "../services/collector.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    if (!pool) return res.status(503).json({ error: "DATABASE_URL is not configured" });
    const { q = "", category = "All", sort = "score" } = req.query;
    const orderBy = sort === "recent" ? "p.last_seen_at DESC" : sort === "evidence" ? "p.evidence_count DESC, p.opportunity_score DESC" : "p.opportunity_score DESC, p.last_seen_at DESC";
    const values = [];
    const conditions = [];
    if (q) {
      values.push("%" + String(q).slice(0, 100) + "%");
      conditions.push("(p.title ILIKE $" + values.length + " OR p.summary ILIKE $" + values.length + ")");
    }
    if (category && category !== "All") {
      values.push(category);
      conditions.push("p.category = $" + values.length);
    }
    const where = conditions.length ? "WHERE " + conditions.join(" AND ") : "";
    const result = await pool.query(
      "SELECT p.*, COALESCE(json_agg(json_build_object('source', s.source, 'title', s.title, 'url', s.url, 'excerpt', s.excerpt, 'points', s.points, 'comments', s.comments, 'publishedAt', s.published_at)) FILTER (WHERE s.id IS NOT NULL), '[]') AS evidence FROM problems p LEFT JOIN problem_evidence pe ON pe.problem_id = p.id LEFT JOIN source_posts s ON s.id = pe.source_post_id " + where + " GROUP BY p.id ORDER BY " + orderBy + " LIMIT 100",
      values
    );
    res.json({ problems: result.rows });
  } catch (error) { next(error); }
});

router.get("/stats", async (_req, res, next) => {
  try {
    if (!pool) return res.status(503).json({ error: "DATABASE_URL is not configured" });
    const result = await pool.query("SELECT COUNT(*)::int AS problems, COALESCE(SUM(evidence_count), 0)::int AS mentions, COUNT(*) FILTER (WHERE evidence_count > 1)::int AS recurring, COUNT(*) FILTER (WHERE opportunity_score >= 60)::int AS high_signal FROM problems");
    res.json(result.rows[0]);
  } catch (error) { next(error); }
});

router.post("/collect", async (_req, res, next) => {
  try { res.json(await collectDiscussions()); }
  catch (error) { next(error); }
});

export default router;
