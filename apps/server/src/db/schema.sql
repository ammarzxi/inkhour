CREATE TABLE IF NOT EXISTS problems (
  id BIGSERIAL PRIMARY KEY,
  fingerprint TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Other',
  evidence_count INTEGER NOT NULL DEFAULT 0,
  discussion_points INTEGER NOT NULL DEFAULT 0,
  discussion_comments INTEGER NOT NULL DEFAULT 0,
  opportunity_score INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'unreviewed',
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS source_posts (
  id BIGSERIAL PRIMARY KEY,
  source TEXT NOT NULL,
  external_id TEXT NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL,
  author TEXT,
  points INTEGER NOT NULL DEFAULT 0,
  comments INTEGER NOT NULL DEFAULT 0,
  published_at TIMESTAMPTZ,
  collected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source, external_id)
);

CREATE TABLE IF NOT EXISTS problem_evidence (
  problem_id BIGINT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  source_post_id BIGINT NOT NULL REFERENCES source_posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (problem_id, source_post_id)
);

CREATE INDEX IF NOT EXISTS problems_category_idx ON problems(category);
CREATE INDEX IF NOT EXISTS problems_score_idx ON problems(opportunity_score DESC);
CREATE INDEX IF NOT EXISTS source_posts_published_idx ON source_posts(published_at DESC);
