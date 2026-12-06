-- New answers are written by Anthropic's Claude, so they are saved with the
-- engine name 'anthropic'. Earlier answers keep the name they were saved with.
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
    values(project,auth.uid(),'assistant',answer,'anthropic',refs,stamp + interval '1 microsecond') returning *;
  update jobs set updated_at=stamp where id=project;
end $$;
revoke all on function save_exchange(uuid,text,text,jsonb) from public;
grant execute on function save_exchange(uuid,text,text,jsonb) to authenticated;
notify pgrst, 'reload schema';
