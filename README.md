# ProblemFetcher

A tool for collecting public discussions, extracting recurring problems, and investigating software opportunities.

## Stack
- Next.js 16, React 19, Tailwind CSS 4
- Express 5
- PostgreSQL
- Hacker News Algolia Search API

## Setup
1. Install Node.js 20+ and PostgreSQL 14+.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `DATABASE_URL`.
4. Initialize the schema: `psql "$DATABASE_URL" -f apps/server/src/db/schema.sql`.
5. Run `npm run dev`.

Web: http://localhost:3000
API: http://localhost:3001/api/health

The first collector uses Hacker News. Extraction and grouping are heuristic and inspectable, not proof of willingness to pay. The dashboard uses sample data until the API and database are configured.
