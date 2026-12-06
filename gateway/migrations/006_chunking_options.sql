-- The chunking menu now has a method plus options. jobs.chunking (migration
-- 005) holds the method. This column holds the options for it:
--   { "size": 1000, "overlap": 20, "passages": 12 }
-- Empty means the server's defaults.
alter table jobs add column if not exists chunking_options jsonb;
notify pgrst, 'reload schema';
