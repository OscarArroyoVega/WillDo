-- Jobbook schema. Copied from docs/api-contract.md ("Database schema").
-- Safe to run more than once.

create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  output_style text not null default 'summary'
    check (output_style in ('summary', 'bullet_points', 'briefing_doc', 'faq')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists sources (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  kind text not null default 'text' check (kind in ('text', 'file')),
  file_name text,
  content text not null,
  char_count integer not null,
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  output_style text,
  engine text,
  citations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists sources_job_id_idx on sources (job_id, created_at);
create index if not exists messages_job_id_idx on messages (job_id, created_at);

alter table jobs enable row level security;
alter table sources enable row level security;
alter table messages enable row level security;

drop policy if exists jobs_owner on jobs;
create policy jobs_owner on jobs for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists sources_owner on sources;
create policy sources_owner on sources for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists messages_owner on messages;
create policy messages_owner on messages for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on jobs, sources, messages to authenticated;
grant all on jobs, sources, messages to service_role;

notify pgrst, 'reload schema';
