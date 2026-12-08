# WillDo

WillDo turns approved project sources into cited answers and user-chosen outputs.

## Repository map

| Path | What it holds |
| --- | --- |
| `frontend/` | The web app (React, Vite). Its commands and traps are in `frontend/CLAUDE.md`. |
| `gateway/` | The API (Express, Supabase), with the business logic and the model calls. Its commands and traps are in `gateway/CLAUDE.md`. |
| `docs/` | `specs/`: product, workspace and API, connections, brand, design. `adr/`: decision records. `archive/`: the earlier Jobbook build, history only. |
| `openspec/` | `specs/`: current behaviour in OpenSpec format. `changes/`: changes in progress. |
| `.claude/` | Shared settings, subagents and skills for Claude Code. Start sessions from the repository root so they apply. |

Install both components with `make install`.

## Standing decisions

- **Naming.** Say **project** in everything a user reads, including API error `message` strings, which the client shows verbatim. Keep `jobs` in API paths, client routes (`/app/jobs/:id`), tables and IDs so existing links and saved history keep working.
- **Sources.** Listing connections returns catalog metadata and never opens the file, bucket or database. Import only on `approved: true` for that project.
- **Grounding.** Answers and outputs cite only evidence retrieved for that request. Each citation keeps `source_id`, locator, `start`, `end` and `excerpt`, with `content.slice(start, end) === excerpt` (JavaScript string offsets, not bytes).
- **Saving.** Chat is research. Save an output only when the user chooses a type. When a model call fails, the UI shows the error and keeps the user's input.

The server-side rules are in `gateway/CLAUDE.md`: access to data, what is decided on the server, migrations, and what a failed model call saves.

## Changing things

- Endpoints: update the route, `frontend/src/api/client.js` and [workspace.md](docs/specs/workspace.md) together.
- `docs/archive/` describes the earlier Jobbook build. Do not follow it.

## Protected paths

Deny rules in `.claude/settings.json`:

- `.env` files at any level: no reading, no editing.
- `connectors.local.json`: no reading, no editing.
- `gateway/migrations/001_init.sql` to `007_outputs_from_sources.sql`: no editing. A new migration gets its own rule once it is applied.
- `docs/archive/`: no editing.

## Checks from the repository root

- `make test`: the gateway's offline tests.
- `make build`: the frontend's production bundle.
- Each component's own commands, and which of them need the owner's go-ahead, are in its `CLAUDE.md`.

Feature details live in `docs/specs/`: [product](docs/specs/prd.md), [workspace and API](docs/specs/workspace.md), [connections](docs/specs/connections.md), [design](docs/specs/design.md). The layout rules are in `openspec/specs/repo-structure/spec.md`, and the exceptions to them in `docs/adr/0001-repo-structure.md`.
