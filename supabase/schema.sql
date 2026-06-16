create extension if not exists "pgcrypto";

create table if not exists public.analyzed_jobs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  raw_input text not null,
  title text not null default 'Not specified',
  company text not null default 'Not specified',
  location text not null default 'Not specified',
  salary text not null default 'Not specified',
  employment_type text not null default 'Not specified',
  seniority text not null default 'Not specified',
  source_url text not null default 'Not specified',
  short_summary text[] not null default '{}',
  actual_work text[] not null default '{}',
  required_skills text[] not null default '{}',
  preferred_skills text[] not null default '{}',
  tools_and_platforms text[] not null default '{}',
  frameworks text[] not null default '{}',
  databases text[] not null default '{}',
  cloud text[] not null default '{}',
  ai_llm_tools text[] not null default '{}',
  role_tags text[] not null default '{}'
);

alter table public.analyzed_jobs enable row level security;

drop policy if exists "Allow service role full access" on public.analyzed_jobs;
create policy "Allow service role full access"
on public.analyzed_jobs
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');
