# Working on WillDo

WillDo is a private project workspace. A project owner approves sources, asks questions, and gets answers that cite the exact passage or database row. A cited answer can then be turned into a saved document: a presentation, a summary, an email or a custom format.

It grew from the Sprint Zero Jobbook build, kept on the `jobbook-mvp` branch. Existing job IDs, URLs and saved answers must continue to work.

## Repository map

| Path | What it holds |
| --- | --- |
| `frontend/` | The web app: React and Vite, in JavaScript. |
| `gateway/` | The API: Express, with Supabase Auth and Postgres. Today it also holds the business logic and the model calls. |
| `docs/` | `specs/` holds the prose project specs: PRD, design, connections, workspace. Read them before changing behaviour. `adr/` holds decision records. `archive/` holds the historical Sprint Zero files and is not a source of requirements. |
| `openspec/` | `specs/` holds OpenSpec-format specs of current system behaviour. `changes/` holds proposals in progress. Prose specs do not go here. |
| `.claude/` | The Claude Code harness: shared settings, subagents and skills. See "Harness" below. |
| `.agents/` | A second copy of the OpenSpec skills, written by `openspec init`. Generated. Do not edit by hand. |

These do not exist yet. Create one only together with its first real content: `contracts/`, `services/`, `packages/`, `infra/`, `scripts/`, `tests/` (cross-service tests only).

Two different things are called "agents". Keep them apart:

- `.claude/agents/` holds subagents that help develop this repository in Claude Code.
- `services/<service>/src/<service>/agentic/` is where the product's own agents will live, the ones that ship to users. None exists yet. Product agent code never goes under `.claude/`.

## Install and run

`make install` installs both components from their lock files. It needs Node.js and GNU make. First-time setup of the `.env` files is in the README.

| Target | What it does |
| --- | --- |
| `make install` | `npm ci` in `gateway/` and `frontend/`. |
| `make dev` | Starts the API on port 3101 and the web app on port 5174. |
| `make test` | The gateway's offline tests. |
| `make build` | The frontend's production bundle. |

There is no `make lint` and no `make gen` yet.

## Repo-wide rules

- Dependencies point one way: `frontend` → `gateway` → `services` → `packages`. The frontend reaches the backend only through the gateway's HTTP API. A service never imports from another service.
- Keep the React and Vite frontend, the Express API, Supabase Auth and the Postgres ownership model.
- User-facing language is "project". Keep `jobs` in the database, in API paths and in code, for compatibility.
- The API description is `docs/specs/workspace.md`. When a request or response changes, change that file in the same change.
- "Contracts first" is a deferred goal, not an active rule. It starts when an OpenAPI file and type generation exist. Create `contracts/` only together with that first machine-readable contract.
- Only a project owner's approval in Sources can start a connection import. Loading the catalog must never fetch the underlying content.
- Treat chat as research. Generate a separate saved output only when the user chooses a tile. Keep templates editable before saving. Show citations in both the chat and the saved output.
- Make failures visible and keep what the user typed.
- When a change touches a workflow, check these four: migration from populated Jobbook data, source isolation, grounding, and the creator flow from start to end.
- Local ports are fixed: the API on 3101 and the web app on 5174. Do not move WillDo to 3001 or 5173. Another project on the owner's machine uses them.
- Any exception to the layout needs a numbered record in `docs/adr/`.

## How work starts

A non-trivial change starts as an OpenSpec change under `openspec/changes/`, with a proposal, tasks and spec deltas, before any code is written. Start one with `/openspec-propose`. Check the specs with `openspec validate --all`, run from the repository root. A change that alters behaviour updates the affected spec in the same commit or pull request. Hotfixes and small fixes that do not change specified behaviour can skip this.

OpenSpec specs grow one change at a time. Write requirements only for the behaviour a change touches. Do not convert the prose specs in `docs/specs/` in bulk; use them as background when writing a change.

## Harness

Start every session from the repository root. Permissions and hooks are read from the folder the session starts in, so a session started inside `gateway/` or `frontend/` runs without them.

Protected paths (deny rules in `.claude/settings.json`):

- `.env` files at any level: no reading, no editing. `.env.example` files are not protected.
- `connectors.local.json`: no reading, no editing. It is the owner's private connection catalog.
- `gateway/migrations/001_init.sql` to `006_chunking_options.sql`: no editing. They are applied. A new migration file can still be added, and it gets its own deny rule once it is applied.
- `docs/archive/`: no editing. It is history.

Hooks: none. There is no formatter to run on edit.

Subagents (`.claude/agents/`):

- `reviewer`: reviews a diff against the `CLAUDE.md` files and the relevant spec. Read-only. Returns findings by severity.
- `eval-runner`: runs one service's evals and returns a short pass/fail summary. No evals exist yet.

Skills (`.claude/skills/`). All seven are generated by OpenSpec. Do not edit them by hand; `openspec update` rewrites them.

- `openspec`: the starting point for any OpenSpec question.
- `openspec-explore`: think through an idea or a problem before proposing a change.
- `openspec-propose`: create a change with its proposal, tasks and spec deltas.
- `openspec-update-change`: revise a change that already exists.
- `openspec-apply-change`: implement the tasks of a change.
- `openspec-sync-specs`: copy a change's spec deltas into the main specs.
- `openspec-archive-change`: close a finished change.

There are no hand-written skills yet. A procedure that has to be explained a second time becomes one, in `.claude/skills/<name>/SKILL.md`.

## Boundaries

Ask first:

- Running `npm run migrate`, `npm run seed` or the live integration suite. They write to a real database, and the suite sends paid model requests.
- Deleting or moving files outside the change you were asked for.
- Adding a top-level directory, a dependency or a global tool.
- Pushing, or opening a pull request.

Never:

- Read, print or change a `.env` file or any key.
- Edit a migration that has already been applied. Add a new numbered file instead.
- Put a secret in `.claude/settings.json` or in any committed file.
- Commit `CLAUDE.local.md` or `.claude/settings.local.json`. Personal instructions go in `CLAUDE.local.md`.
- Create `.claude/settings.json`, `.claude/hooks/` or `.claude/agents/` anywhere below the root.

## Pointers

- Each component has its own `CLAUDE.md` with its commands, conventions and traps: `frontend/CLAUDE.md`, `gateway/CLAUDE.md`.
- The layout rules are in `openspec/specs/repo-structure/spec.md`.
- The layout decision and its current exceptions are in `docs/adr/0001-repo-structure.md`.
- Setup, upgrade from Jobbook and the live test suite are in `README.md`.
