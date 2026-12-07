-- Output types are now of two kinds: built from a selected chat answer, or
-- built from the project's sources with no chat.
--   output_types.needs_chat  true: the type needs a selected chat answer.
--                            false: it reads the project's sources.
--                            Types saved before this migration become true,
--                            so they keep working as they did.
--   outputs.message_id       may now be empty: an output built from the
--                            sources belongs to no chat answer. Existing rows
--                            keep their answer.
alter table output_types add column if not exists needs_chat boolean not null default true;
alter table outputs alter column message_id drop not null;

-- The policy from migration 002 only let a row in when its message belonged to
-- the project, so it refused a row with no message. Reading and writing are
-- both still limited to the user's own projects. A message, when there is
-- one, must still be a message of that same project.
drop policy if exists project_owner on outputs;
create policy project_owner on outputs for all to authenticated
  using (exists(select 1 from jobs where jobs.id=outputs.job_id and jobs.user_id=auth.uid()))
  with check (
    exists(select 1 from jobs where jobs.id=outputs.job_id and jobs.user_id=auth.uid())
    and (
      outputs.message_id is null
      or exists(select 1 from messages
        where messages.id=outputs.message_id and messages.job_id=outputs.job_id)
    )
  );
notify pgrst, 'reload schema';
