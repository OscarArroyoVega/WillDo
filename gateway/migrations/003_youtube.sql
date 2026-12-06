-- YouTube sources: a new source kind, and a link back to the original.
alter table sources add column if not exists url text;
alter table sources drop constraint if exists sources_kind_check;
alter table sources add constraint sources_kind_check
  check (kind in ('text','file','folder','postgres','sqlite','s3','youtube'));
notify pgrst, 'reload schema';
