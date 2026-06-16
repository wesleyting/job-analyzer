# Job Market Analyzer

A minimal personal research tool for collecting job posts, analyzing them with DeepSeek, filtering saved jobs, seeing market pattern counts, and copying selected jobs into ChatGPT for deeper review.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase/PostgreSQL
- DeepSeek API
- Vercel-ready environment variables

## Setup

1. Install dependencies:

```bash
corepack pnpm install
```

2. Create a Supabase project:

- Go to Supabase and create a new project.
- Open the project SQL editor.
- Paste and run the contents of `supabase/schema.sql`.
- Open Project Settings, then API.
- Copy the Project URL into `NEXT_PUBLIC_SUPABASE_URL`.
- Copy the anon public key into `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Copy the service role key into `SUPABASE_SERVICE_ROLE_KEY`.

Keep the service role key server-side only. Do not expose it in browser code.

3. Create a DeepSeek API key:

- Create or open your DeepSeek account.
- Create an API key from the DeepSeek API dashboard.
- Put that key in `DEEPSEEK_API_KEY`.

4. Copy `.env.example` to `.env.local` and fill in:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DEEPSEEK_API_KEY=
```

5. Start the app:

```bash
corepack pnpm dev
```

Then open `http://localhost:3000`.

## Vercel

Add the same four environment variables in Vercel Project Settings before deploying:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `DEEPSEEK_API_KEY`

The Supabase schema still needs to be run once in Supabase before the deployed app can save jobs.

## Notes

- Analysis is intentionally conservative. Missing or unclear scalar fields are returned as `Not specified`.
- Include and exclude filters only change the visible list. They do not mutate saved jobs.
- Filter options grow from analyzed jobs. Common aliases are normalized first, so terms like `HTML5` and `HTML`, or `React.js` and `React`, match the same filter.
- Export copies a structured Markdown report for selected jobs.
- PDF export, accounts, resume generation, and cover letters are intentionally out of scope.
