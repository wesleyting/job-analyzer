# Job Market Analyzer

A personal dashboard for turning job descriptions into structured, searchable research.

Each pasted description is sent to the DeepSeek API, validated against a Zod schema, and stored in Supabase so recurring skills, tools, frameworks, and role types can be compared across listings.

![Job Market Analyzer dashboard with a job-description input, include and exclude filters, analyzed listings, and market-pattern counts](docs/screenshots/job-market-analyzer-dashboard.png)

## What it does

- Converts pasted job descriptions into validated, structured records
- Filters saved jobs by skills, tools, frameworks, and role tags
- Counts recurring requirements across saved listings
- Exports selected listings as a Markdown report
- Stores source URLs as references without fetching them on the server

## Technical highlights

- Next.js and TypeScript application architecture
- DeepSeek API responses validated with Zod before database storage
- Supabase persistence through a server-only database client
- Request validation and input limits before paid API calls
- Server-side URL fetching intentionally disabled

## Stack

Next.js | TypeScript | Tailwind CSS | Supabase/PostgreSQL | DeepSeek API | Zod

## Run locally

```bash
corepack pnpm install
```

Copy `.env.example` to `.env.local` and provide:

```env
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SECRET_KEY=
DEEPSEEK_API_KEY=
```

Run `supabase/schema.sql` in the Supabase SQL editor, then start the app:

```bash
corepack pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Availability

There is no public demo because this is a personal research tool that stores private job-search data and uses a paid analysis API.

This project is intended to run locally. Do not deploy it publicly without adding authentication and rate limiting.

Never commit `.env.local` or expose the Supabase secret/service-role key or DeepSeek API key. Submitted descriptions are processed by DeepSeek and stored in Supabase.
