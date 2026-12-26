const categories = [
  ["Agency operations", /agency|client approval|creative review|campaign|marketing team|content approval/i],
  ["Freelancing", /freelanc|invoice|proposal|contractor|client payment/i],
  ["Developer tools", /developer|webhook|api|deployment|debug|integration|github/i],
  ["Small business", /small business|shop owner|retail|restaurant|inventory|booking/i],
  ["Team operations", /team|meeting|handoff|workflow|project management|remote work/i],
  ["Personal productivity", /personal|calendar|notes|task|organize|remember/i]
];
const stopWords = new Set(["about","after","again","also","because","being","could","does","from","have","having","into","just","more","most","other","really","some","that","their","there","these","they","this","those","through","using","very","what","when","where","which","while","with","would","your","you","than","then","them","people","someone","anyone","need","want","like","make"]);

export function extractProblem(post) {
  const text = [post.title, post.story_text].filter(Boolean).join(" ").replace(/<[^>]*>/g, " ");
  const category = categories.find((entry) => entry[1].test(text))?.[0] ?? "Other";
  const title = (post.title || "Unclear workflow problem").replace(/^ask hn:\s*/i, "").replace(/^show hn:\s*/i, "").replace(/\s+/g, " ").trim().slice(0, 180);
  const summary = (post.story_text || post.title || "").replace(/<[^>]*>/g, " ").replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim().slice(0, 280);
  const tokens = title.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
  const key = [...new Set(tokens.filter((token) => !stopWords.has(token)))].sort().slice(0, 8).join("-");
  return { title, summary: summary || "A discussion that may indicate friction in this workflow.", category, fingerprint: category + ":" + (key || title.toLowerCase().slice(0, 40)) };
}

export function calculateOpportunityScore({ evidenceCount, points, comments, publishedAt }) {
  const ageDays = Math.max(0, (Date.now() - new Date(publishedAt || Date.now()).getTime()) / 86400000);
  const recency = Math.max(0, 25 - Math.min(ageDays, 20) * 1.25);
  const evidence = Math.min(evidenceCount * 20, 40);
  const discussion = Math.min(Math.log1p(points) * 6 + Math.log1p(comments) * 4, 45);
  return Math.min(100, Math.round(evidence + discussion + recency));
}
