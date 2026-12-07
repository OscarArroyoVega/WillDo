# WillDo

WillDo turns approved project sources into cited answers and user-chosen outputs.

## Repository map

| Path | What it holds |
| --- | --- |
| `frontend/` | The web app (React, Vite). Its commands and traps are in `frontend/CLAUDE.md`. |
| `gateway/` | The API (Express, Supabase), with the business logic and the model calls. Its commands and traps are in `gateway/CLAUDE.md`. |
| `docs/` | `specs/`: product, workspace and API, connections, design. `adr/`: decision records. `archive/`: the earlier Jobbook build, history only. |
| `openspec/` | `specs/`: current behaviour in OpenSpec format. `changes/`: changes in progress. |
| `.claude/` | Shared settings, subagents and skills for Claude Code. Start sessions from the repository root so they apply. |

Install both components with `make install`.

## Standing decisions

- **Naming.** Say **project** in everything a user reads, including API error `message` strings, which the client shows verbatim. Keep `jobs` in API paths, client routes (`/app/jobs/:id`), tables and IDs so existing links and saved history keep working.
- **Access.** Route handlers query through `req.supabase`, the signed-in user's token, so row-level security applies. `getAdminClient()` is for `seed.js` and test helpers only. Another user's project returns 404.
- **Sources.** Listing connections returns catalog metadata and never opens the file, bucket or database. Import only on `approved: true` for that project.
- **Server-side configuration.** Connector paths, SQL, buckets, credentials and OpenRouter model slugs are set by the deployment owner on the server. Never accept them from a request or expose them to the client.
- **Grounding.** Answers and outputs cite only evidence retrieved for that request. Each citation keeps `source_id`, locator, `start`, `end` and `excerpt`, with `content.slice(start, end) === excerpt` (JavaScript string offsets, not bytes).
- **Saving.** Chat is research. Save an output only when the user chooses a type. Call the model before writing: a failed call saves no chat turn, output or draft, and the UI shows the error and keeps the user's input.

## Changing things

- Schema: add a new numbered, idempotent file in `gateway/migrations/`. Never edit an applied migration (`001` to `007`); they are applied on existing installations. New tables need row-level security, an owner policy through `jobs.user_id`, and grants to `authenticated`.
- Endpoints: update the route, `frontend/src/api/client.js` and [workspace.md](docs/specs/workspace.md) together.
- `docs/archive/` describes the earlier Jobbook build. Do not follow it.

## Protected paths

Deny rules in `.claude/settings.json`:

- `.env` files at any level: no reading, no editing.
- `connectors.local.json`: no reading, no editing.
- `gateway/migrations/001_init.sql` to `007_outputs_from_sources.sql`: no editing. A new migration gets its own rule once it is applied.
- `docs/archive/`: no editing.

## Checks from the repository root

- Gateway changes: `npm --prefix gateway test` (offline)
- Frontend changes: `npm --prefix frontend run build`
- Run the migrate, seed and live integration commands (see README) only when asked. They write to the Supabase project in `gateway/.env`, and the integration suite sends real model requests.

Feature details live in `docs/specs/`: [product](docs/specs/prd.md), [workspace and API](docs/specs/workspace.md), [connections](docs/specs/connections.md), [design](docs/specs/design.md). The layout rules are in `openspec/specs/repo-structure/spec.md`, and the exceptions to them in `docs/adr/0001-repo-structure.md`.
