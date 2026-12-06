-- Chat settings kept per project. All three start empty, which means "use the
-- server's default" and "never cleared".
--   chat_model       the model picked for the chat (an id from the server's list)
--   chunking         how sources are cut into passages (an id from the server's list)
--   chat_cleared_at  the time of the last message before the user cleared the
--                    conversation. Earlier messages stay saved, because saved
--                    outputs belong to them, but they are no longer shown or
--                    sent to the model.
alter table jobs add column if not exists chat_model text;
alter table jobs add column if not exists chunking text;
alter table jobs add column if not exists chat_cleared_at timestamptz;
notify pgrst, 'reload schema';
