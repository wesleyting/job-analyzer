# Job Market Analyzer

A private job-research dashboard that turns pasted job descriptions into structured, searchable records.

The app uses DeepSeek to classify a listing, stores the result in Supabase, and makes it easier to compare recurring skills, tools, frameworks, and role types across saved jobs.

## Features

- Analyze pasted job descriptions into consistent, validated fields
- Save and review listings in Supabase
- Filter jobs by skills, tools, frameworks, and role tags
- Compare recurring requirements across saved jobs
- Export selected listings as a structured Markdown report
- Protect the dashboard and all job-data API routes with a personal access password

Source URLs are stored only as optional reference links. The server does not fetch user-provided URLs.

## Stack

- Next.js and TypeScript
- Tailwind CSS
- Supabase and PostgreSQL
- DeepSeek API
- Zod
- Signed HTTP-only session cookies with `jose`

## Local setup

1. Install dependencies:

```bash
corepack pnpm install
```

2. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.

3. Copy `.env.example` to `.env.local` and add the required values:

```env
APP_PASSWORD=
SESSION_SECRET=
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SECRET_KEY=
DEEPSEEK_API_KEY=
```

Use a password-manager-generated value of at least 16 characters for `APP_PASSWORD`.

Generate a session secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

`SUPABASE_SERVICE_ROLE_KEY` is also accepted as an alternative to `SUPABASE_SECRET_KEY`.

4. Start the development server:

```bash
corepack pnpm dev
```

Then open [http://localhost:3000](http://localhost:3000) and enter the configured access password.

## Deployment

This is intentionally a single-user personal tool, not a public multi-user service.

When deploying to Vercel, add all five environment variables to both Preview and Production. The password gate covers the dashboard and every job-data route. Sessions last seven days and are stored in signed, HTTP-only cookies.

To sign out every existing session, rotate `SESSION_SECRET` and redeploy. To change future logins, update `APP_PASSWORD`.

There is no public live demo because saved job descriptions are private and each analysis uses a paid API.

## Security notes

- Never commit `.env.local` or any other environment file.
- Keep `APP_PASSWORD`, `SESSION_SECRET`, the Supabase secret/service-role key, and `DEEPSEEK_API_KEY` server-side.
- Job descriptions submitted for analysis are sent to DeepSeek and stored in Supabase.
- The app requires pasted listing text and never fetches the optional source URL, avoiding server-side request forgery through URL imports.
- Input lengths are capped before invoking DeepSeek.

## Commands

```bash
corepack pnpm lint
corepack pnpm build
```
