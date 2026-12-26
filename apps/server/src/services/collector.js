import { pool } from "../db.js";
import { calculateOpportunityScore, extractProblem } from "./extract.js";

const queries = [
  '"how do you manage" OR "manual process"',
  '"frustrated with" OR "pain point"',
  '"spreadsheet" AND "workflow"',
  '"I wish there was" OR "looking for a tool"'
];

async function searchHackerNews(query) {
  const url = new URL("https://hn.algolia.com/api/v1/search_by_date");
  url.searchParams.set("query", query);
  url.searchParams.set("tags", "story");
  url.searchParams.set("hitsPerPage", "25");
  const response = await fetch(url, { headers: { "User-Agent": "ProblemFetcher/1.0" } });
  if (!response.ok) throw new Error("Hacker News search failed: " + response.status);
  const data = await response.json();
  return data.hits ?? [];
}

export async function collectDiscussions() {
  if (!pool) throw new Error("DATABASE_URL is not configured");
  const batches = await Promise.all(queries.map(searchHackerNews));
  const hits = new Map();
  for (const hit of batches.flat()) if (hit.objectID && hit.title) hits.set(hit.objectID, hit);

  let saved = 0;
  let skipped = 0;
  for (const hit of hits.values()) {
    const extracted = extractProblem(hit);
    const publishedAt = hit.created_at || new Date().toISOString();
    const points = Number(hit.points || 0);
    const comments = Number(hit.num_comments || 0);
    const score = calculateOpportunityScore({ evidenceCount: 1, points, comments, publishedAt });
    const url = hit.url || "https://news.ycombinator.com/item?id=" + hit.objectID;
    const excerpt = (hit.story_text || hit.title || "").replace(/<[^>]*>/g, " ").slice(0, 500);
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      const source = await client.query(
        "INSERT INTO source_posts (source, external_id, title, excerpt, url, author, points, comments, published_at) VALUES ('hackernews', $1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (source, external_id) DO NOTHING RETURNING id",
        [String(hit.objectID), hit.title, excerpt, url, hit.author || null, points, comments, publishedAt]
      );

      if (source.rowCount === 0) {
        await client.query("COMMIT");
        skipped += 1;
        continue;
      }

      const problem = await client.query(
        "INSERT INTO problems (fingerprint, title, summary, category, evidence_count, discussion_points, discussion_comments, opportunity_score) VALUES ($1, $2, $3, $4, 1, $5, $6, $7) ON CONFLICT (fingerprint) DO UPDATE SET evidence_count = problems.evidence_count + 1, discussion_points = problems.discussion_points + EXCLUDED.discussion_points, discussion_comments = problems.discussion_comments + EXCLUDED.discussion_comments, opportunity_score = GREATEST(problems.opportunity_score, EXCLUDED.opportunity_score), last_seen_at = NOW(), updated_at = NOW() RETURNING id",
        [extracted.fingerprint, extracted.title, extracted.summary, extracted.category, points, comments, score]
      );
      await client.query("INSERT INTO problem_evidence (problem_id, source_post_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [problem.rows[0].id, source.rows[0].id]);
      await client.query("COMMIT");
      saved += 1;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  return { collected: hits.size, processed: saved, skipped, source: "Hacker News" };
}
