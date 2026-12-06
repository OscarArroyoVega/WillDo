# 0001. Repository structure

- Status: accepted
- Date: 2026-12-06

## Context

WillDo grew from a generated starter build with two folders, `client/` and `server/`, plus the generator's own tooling. There was one instruction file and no shared harness settings. Sessions had no guardrails and no agreed place for specs, decisions or contracts.

The layout rules are now written down in the repo-structure spec (`openspec/specs/repo-structure/spec.md`). That spec describes a frontend, a thin gateway and Python services. The code today is a React app and one Express API that does everything, both in JavaScript.

## Decision

Adopt the layout in the spec, by moving and renaming only. No behaviour was changed.

- `client/` became `frontend/`.
- `server/` became `gateway/`.
- `specs/archive/` became `docs/archive/`.
- The prose project specs (PRD, design, connections, workspace) moved from `specs/` to `docs/specs/`. There is no top-level `specs/` folder any more.
- A root `Makefile` wraps the existing commands: `install`, `dev`, `test`, `build`.
- Instructions are split into a root `CLAUDE.md`, `frontend/CLAUDE.md` and `gateway/CLAUDE.md`.
- The Claude Code harness lives in `.claude/` at the repository root only: deny rules in `settings.json`, two subagents (`reviewer`, `eval-runner`) and the skills OpenSpec generates.
- OpenSpec is initialised for Claude Code. The layout spec lives at `openspec/specs/repo-structure/spec.md`.
- The generator kit was removed: `presenter/`, seven commands and four subagents. It pointed at files that had moved and at ports this project must not use, and two of its flags delete the app folders. It remains in the `upstream` remote and in git history.

## Exceptions to the spec

Each of these stays until the follow-up named with it is done.

1. **There is no `contracts/` folder.** No machine-readable contract exists yet. The API description is `docs/specs/workspace.md`. "Contracts first" is a deferred goal, not an active rule. It starts when an OpenAPI file and type generation exist. `contracts/` is created together with that first file, and `make gen` with it.
2. **`gateway/` holds business logic and calls models.** The spec allows it authentication, routing, rate limiting and streaming only. The logic is in `gateway/lib/` (`answerEngine.js`, `chunking.js`, `connectors.js`, `youtube.js`, `youtubeCaptions.js`, `claude.js`, `openrouter.js`). Follow-up: move it into a service.
3. **There is no `services/` folder.** No service exists, so none of the service shape applies yet: no `agentic/`, no prompts as files (prompts are inline strings, for example `rules` in `gateway/lib/answerEngine.js`), and no `evals/`.
4. **There is no `docker-compose.yml` and no `Dockerfile`.** The project has never been containerised.
5. **The `Makefile` has no `lint` and no `gen` target.** No linter is configured, and there is nothing to generate from.
6. **There are no hooks.** The only hook planned was format-on-edit, and no formatter is configured.
7. **`.agents/` is a top-level folder that the layout does not list.** `openspec init` writes a second copy of its skills there. The spec says generated files stay where the tool puts them, so it stays.

`packages/`, `infra/`, `scripts/` and the top-level `tests/` do not exist either. That follows the spec: a directory exists only when it holds real content.

## Consequences

- The prose specs are not converted into OpenSpec specs. This follows the OpenSpec guidance for existing projects: write specs only for what a change touches, and treat existing documents as background. A draft translation of the connections spec was written and then withdrawn; it is in git history at commit `e58ccb3`.
- The spec first said `frontend/` and `gateway/` must be TypeScript. The owner changed it on 2026-12-06 to "JavaScript or TypeScript", because there is no plan to convert. So the language of the two components is not an exception.
- Old paths in notes, bookmarks or open pull requests (`server/…`, `client/…`, `specs/archive/…`) need updating.
- The package names `willdo-server` and `willdo-client` were left as they are, to keep the lock files unchanged.
- The comment at the top of `gateway/migrations/001_init.sql` still names `docs/api-contract.md`. Applied migrations are not edited. The file it means is `docs/archive/api-contract.md`.
- Sessions must start from the repository root, or the permissions in `.claude/settings.json` do not apply.
- Applied migrations are protected one file at a time. When a new migration has been applied, add a deny rule for it.
- `openspec validate` passes for the layout spec. In `--strict` mode it warns that two requirements ("Instruction files" and "Right mechanism for each kind of rule") are longer than 500 characters. They were left as written, because shortening them means splitting requirements, not reformatting.
