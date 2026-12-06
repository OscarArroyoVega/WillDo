# Design

## Context

`specs/connections.md` mixes three kinds of content: behaviour, instructions for the owner, and notes about the code. Only behaviour belongs in an OpenSpec spec. See proposal.md for why the file is being translated.

The limits in the prose were checked against the code and match: 100 entries and 240,000 bytes (`gateway/lib/connectors.js`, `gateway/lib/youtube.js`), 3,000 folder entries (`gateway/lib/connectors.js`), ten sources (`gateway/routes/sources.js`).

## Goals / Non-Goals

**Goals:**

- Every behaviour rule in the prose file appears as a requirement with at least one scenario.
- Every other sentence in the prose file has a named new home, so deleting the file loses nothing.

**Non-Goals:**

- Changing any behaviour or any code.
- Translating `specs/workspace.md`. That is the next change.
- Writing tests for the scenarios. Existing tests already cover part of them; closing the gaps is separate work.

## Decisions

### Where each part of the prose file goes

| Part of `specs/connections.md` | Goes to | Why |
| --- | --- | --- |
| Opening paragraph (listing, approval, snapshot, removal) | spec | Behaviour. |
| Source table (scope and evidence locator per kind) | spec, one requirement per kind | Behaviour. One requirement per kind keeps each one short and testable. |
| "Give its role ListBucket… and GetObject…" in the S3 row | guide | Advice to the owner. |
| "Add source layout": order of tiles, "Coming soon" last | not copied | Already in `docs/specs/design.md`. |
| "Add source layout": nothing read before approval, "Coming soon" cannot be picked | spec | Behaviour. |
| "YouTube videos": links, captions, language choice, failure, refusals, once per project | spec | Behaviour. |
| "The fetch is unofficial…" paragraph, and where the code lives | guide | A warning and a code note, not a rule the system follows. |
| "Owner configuration": the variable name, the example JSON, database login advice, laptop and hosted setups | guide | Instructions for the owner. |
| "The browser never supplies a filesystem path…" | spec | Behaviour, and a security rule. |
| "Snapshot limits" | spec | Behaviour. |

Alternative considered: keep the owner instructions inside the spec as notes. Rejected, because a spec that carries setup advice stops being a list of checkable rules.

### One capability, not several

All of it goes into one capability, `source-connections`. YouTube could be its own capability, but it shares approval, snapshots and limits with the other kinds, so splitting would repeat those rules.

### API shapes stay out

Status codes and request bodies for the connections API are in `specs/workspace.md`. They are not copied here, so they are not described twice. They move when that file is translated.

### Statements that go slightly beyond the prose

These scenarios spell out something the prose implies but does not say word for word. Each needs the owner's eye during review:

- **Listing shows "nothing else"** besides title, kind and scope. The prose says what it exposes; the spec adds that this is all.
- **S3: only objects under the prefix are read.** The prose gives the scope as "bucket and prefix".
- **PostgreSQL: a read past the timeout stops the import and shows the failure.** The prose names the timeouts only.
- **A browser-supplied path or SQL statement is not used.** The prose says the browser "never supplies" them.
- **A full project refuses an eleventh source.** The prose says a connection "counts as one of ten".
- **An oversized scope is not saved in part.** The prose says it "fails visibly". The "no partial source" wording comes from the release acceptance table in `docs/specs/prd.md`.
- **No audio or video is saved.** The prose says "only the transcript text is saved".
- **The same video twice is refused.** The prose says a video "can be added once per project".

## Risks / Trade-offs

- [Meaning shifts in translation] → The owner reviews the spec against the prose before the prose is deleted. The list above marks the places most likely to differ.
- [The guide is forgotten and setup knowledge is lost] → Writing the guide is a task that comes before the delete task, and the delete task checks that the guide exists.
- [Links to the old file break] → A task searches the repository for `specs/connections.md` after the delete and must find none outside this change and the decision record's history.
- [The spec states rules that no test covers] → Accepted for now. The spec describes current behaviour; test coverage is tracked separately.
