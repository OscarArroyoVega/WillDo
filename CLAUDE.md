# Working on WillDo

WillDo turns project evidence into cited conversation and reusable documents. Read [PRD](specs/prd.md), [workspace contract](specs/workspace.md), [source connections](specs/connections.md), and [design](specs/design.md) before changing a workflow.

- The product baseline is the Sprint Zero build on `jobbook-mvp`. Keep the React/Vite client, Express API, Supabase Auth and Postgres ownership model. Existing job IDs, URLs and saved answers must continue to work.
- User-facing language is “project.” Keep `jobs` in persistence and API paths for compatibility. Add idempotent migrations in `server/migrations`; run them in filename order. Use the user's token in data routes.
- Only a project owner's approval in Sources can initiate a connection import. Loading the catalog must never fetch underlying content. Scope credentials, paths, database tables and model slugs on the server.
- Treat chat as research. Generate a separate saved output only when the user chooses a tile. Keep templates editable before saving and expose citations in both the chat and the artifact.
- Make failures visible and preserve the user's input. Check migration from populated Jobbook data, source isolation, grounding, and the end-to-end creator flow.
- Run `npm test` in server and `npm run build` in client. The setup and live integration commands are in the root README. Historical Sprint Zero files describe the previous build.
- Local ports are fixed: the API runs on 3101 and the client on 5174. Do not move WillDo to 3001 or 5173; another project on the owner's machine uses them.
