# Proposal

## Why

How sources are imported is described today in a prose file, `specs/connections.md`. The owner decided to translate the prose specs into OpenSpec specs, one at a time, so that behaviour is written as checkable requirements and lives in one place. Source connections goes first because it is self-contained and already describes behaviour.

## What Changes

- Add a new capability spec, `source-connections`, that states the rules of `specs/connections.md` as requirements with scenarios. The meaning does not change. No code changes.
- Move the parts of the prose file that are instructions for the owner, not behaviour, into a guide: `docs/guides/source-connections-setup.md`. These are the example catalog file, the S3 and database access advice, and the note that the YouTube caption fetch is unofficial.
- Delete `specs/connections.md` once both files above exist, so nothing is described twice.
- Point every reference to `specs/connections.md` at the new spec or the new guide.

What is deliberately left out of the new spec:

- The order and look of the source tiles. That is already in `docs/specs/design.md`. The spec keeps only the behaviour: nothing is read before approval, and "Coming soon" types cannot be picked.
- The exact request and response shapes of the connections API. They stay in `specs/workspace.md` until that file is translated.

## Capabilities

### New Capabilities

- `source-connections`: how a source gets into a project. Covers the owner's catalog and who can see it, approval before any read, the kinds of source and their evidence locators, YouTube transcripts, snapshot limits and refresh, and what the browser may never supply.

### Modified Capabilities

None.

## Impact

- No code, API, database or dependency changes.
- New files: `openspec/specs/source-connections/spec.md` (when the change is archived) and `docs/guides/source-connections-setup.md`.
- Deleted file: `specs/connections.md`.
- References to update: `README.md`, `gateway/README.md`, `gateway/CLAUDE.md`, `gateway/.env.example`, the `.gitignore` comment, `.claude/agents/reviewer.md`, the root `CLAUDE.md`, `openspec/config.yaml` and `docs/adr/0001-repo-structure.md`.
- `docs/guides/` is a new folder inside `docs/`. It is not a new top-level folder, so no layout exception is needed.
