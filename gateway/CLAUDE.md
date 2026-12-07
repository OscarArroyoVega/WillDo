# gateway

The WillDo API. Express 5 on Node.js, written in CommonJS JavaScript. It checks the Supabase sign-in token, loads the project, and serves sources, connections, chat, the output studio and export under `/api/jobs/:jobId`. The API description is `../docs/specs/workspace.md`.

Today this component also holds the business logic and the model calls. That is a recorded exception to the layout spec (see `../docs/adr/0001-repo-structure.md`). Do not add more of either here without checking that record first.

## Commands

Run these from `gateway/`.

| Command | What it does |
| --- | --- |
| `npm ci` | Installs dependencies from the lock file. |
| `npm test` | Offline regression tests (`node --test`). No network, no database. |
| `npm start` | Starts the API on port 3101. Needs `gateway/.env`. |

There is no build step, no linter and no formatter.

`npm run migrate` and `npm run seed` write to the database named in `gateway/.env`. Ask before running them. The root README explains both.

## Where things are

- `index.js`: entry point. Mounts every route and turns errors into `{ error, message }`.
- `env.js`: loads `gateway/.env`. Values missing there are read from the `.env` at the repository root.
- `middleware/auth.js`: checks the bearer token and puts `req.user` and `req.supabase` on the request.
- `middleware/loadJob.js`: loads the project named in the path, or answers 404.
- `routes/`: one file per resource. Thin handlers.
- `lib/`: the logic. `answerEngine.js` (retrieval and grounded answers), `chunking.js`, `connectors.js` (folder, S3, SQLite, PostgreSQL imports), `youtube.js` and `youtubeCaptions.js`, `claude.js` and `openrouter.js` (model calls), `http.js` (errors and row shapes), `outputStyles.js`.
- `migrations/`: numbered SQL files, applied by `migrate.js`.
- `tests/`: `workspace.test.js` and `youtube.test.js` run with `npm test`.

## Conventions

- A schema change is a new numbered file in `migrations/`. `migrate.js` applies files in filename order and records each name, so a file that has been applied is never run again. Never edit an applied migration. Write each one so it is safe to run on a database that already has data. A new table needs row-level security, an owner policy through `jobs.user_id`, and grants to `authenticated`.
- Data routes use `req.supabase`, the client that acts as the signed-in user. Row-level security then limits every read and write to that user's rows. `getAdminClient()` is for `seed.js` and the test helpers only, never for a route.
- Errors are thrown as `HttpError` from `lib/http.js` and leave as `{ error, message }`. A request for another user's project answers 404, not 403.
- Credentials, connector paths, SQL, buckets and database tables are decided here, on the server. A request must not be able to set them, and they are never sent to the browser.
- Model names are decided here too, with one exception: the chat model. The browser gets a menu of ids and labels that the server builds, and sends back one id. An id that is not on the menu is refused. The models for outputs and for the creator are set by the owner, and a request cannot change them.
- A failed model call saves nothing: no chat turn, no output, no draft.

## Known traps

- On Windows, `npm test` reports 25 of 26 passing. The test "folder evidence links resolve to the original file…" creates a symlink, and Windows refuses with `EPERM`. This is the machine, not the code.
- `tests/integration.test.js` is not part of `npm test`. It is the live suite: it needs a running API and a dedicated Supabase test project, and it sends paid model requests. Ask before running it.
- If `gateway/.env` is missing and the root `.env` has the Supabase keys, `env.js` copies the root file to `gateway/.env` at startup.
- The API only accepts browser requests from `http://localhost:5174` unless `CLIENT_ORIGIN` is set.
- The port is the constant `PORT` in `index.js`. It is not read from the environment.
- The YouTube caption fetch in `lib/youtubeCaptions.js` is unofficial and can stop working without notice. It is kept in its own file so it can be replaced. See `../docs/specs/connections.md`.
- The package is still named `willdo-server` in `package.json`.
