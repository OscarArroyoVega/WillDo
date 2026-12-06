alter table sources add column if not exists sections jsonb not null default '[]';
alter table sources add column if not exists connector_id text;
alter table sources drop constraint if exists sources_kind_check;
alter table sources add constraint sources_kind_check check (kind in ('text','file','folder','postgres','sqlite','s3'));
create unique index if not exists unique_project_connection on sources(job_id, connector_id) where connector_id is not null;

-- Scope direct Data API writes to the same parent project as API requests.
drop policy if exists sources_owner on sources;
create policy sources_owner on sources for all to authenticated
  using (auth.uid()=user_id and exists(select 1 from jobs where jobs.id=sources.job_id and jobs.user_id=auth.uid()));
drop policy if exists messages_owner on messages;
create policy messages_owner on messages for all to authenticated
  using (auth.uid()=user_id and exists(select 1 from jobs where jobs.id=messages.job_id and jobs.user_id=auth.uid()));

create table if not exists output_types (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs on delete cascade,
  title text not null check (length(title) between 1 and 80),
  instructions text not null check (length(instructions) between 1 and 2000),
  unique(job_id,title)
);
create table if not exists outputs (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs on delete cascade,
  message_id uuid not null references messages on delete cascade,
  title text not null,
  content text not null,
  citations jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists outputs_job_idx on outputs(job_id,created_at);
alter table output_types enable row level security;
alter table outputs enable row level security;
drop policy if exists project_owner on output_types;
create policy project_owner on output_types for all to authenticated
  using (exists(select 1 from jobs where jobs.id=output_types.job_id and jobs.user_id=auth.uid()));
drop policy if exists project_owner on outputs;
create policy project_owner on outputs for all to authenticated
  using (exists(select 1 from jobs where jobs.id=outputs.job_id and jobs.user_id=auth.uid()))
  with check (exists(select 1 from messages join jobs on jobs.id=messages.job_id
    where messages.id=outputs.message_id and jobs.id=outputs.job_id and jobs.user_id=auth.uid()));
grant select,insert,update,delete on output_types,outputs to authenticated;
grant all on output_types,outputs to service_role;

-- Serialize imports on the parent row, including requests from older clients.
create or replace function check_project_source_limit() returns trigger language plpgsql as $$
begin
  perform id from jobs where id=new.job_id and user_id=auth.uid() for update;
  if (select count(*) from sources where job_id=new.job_id) >= 10 then
    raise exception 'Project source limit reached' using errcode='WD010';
  end if;
  return new;
end $$;
drop trigger if exists source_limit on sources;
create trigger source_limit before insert on sources for each row execute function check_project_source_limit();

-- Both chat turns commit together and sort in conversation order.
create or replace function save_exchange(project uuid, question text, answer text, refs jsonb)
returns setof messages language plpgsql security invoker as $$
declare stamp timestamptz;
begin
  perform id from jobs where id=project and user_id=auth.uid() for update;
  if not found then raise exception 'Project unavailable'; end if;
  select greatest(clock_timestamp(), coalesce(max(created_at) + interval '1 microsecond', now()))
    into stamp from messages where job_id=project;
  return query insert into messages(job_id,user_id,role,content,created_at)
    values(project,auth.uid(),'user',question,stamp) returning *;
  return query insert into messages(job_id,user_id,role,content,engine,citations,created_at)
    values(project,auth.uid(),'assistant',answer,'openrouter',refs,stamp + interval '1 microsecond') returning *;
  update jobs set updated_at=stamp where id=project;
end $$;
revoke all on function save_exchange(uuid,text,text,jsonb) from public;
grant execute on function save_exchange(uuid,text,text,jsonb) to authenticated;
notify pgrst, 'reload schema';
