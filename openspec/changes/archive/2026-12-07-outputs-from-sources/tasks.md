# Tasks

## 1. Database

- [x] 1.1 Add `gateway/migrations/007_outputs_from_sources.sql` as described in design.md, decision 2: the `needs_chat` column on `output_types` (default true), `outputs.message_id` no longer required, the replaced `project_owner` policy on `outputs`, and the schema reload. Do not edit migrations 001 to 006. Verify: the file can be read top to bottom as safe to run twice (`if not exists`, `drop policy if exists`), and both the read rule and the write rule of the policy check that the project belongs to the user.
- [x] 1.2 Ask the owner before running `npm run migrate` in `gateway/`, then run it. Verify: the command reports 007 as applied, and `GET /studio/outputs` on a project with older outputs still returns them.

## 2. Passages for a sources output

- [x] 2.1 In `gateway/lib/answerEngine.js`, move the chunk-cutting loop out of `retrieve` so it can be shared, and add the function that chooses passages spread across the sources (design.md, decision 4), with the two limits as constants. Export it. Verify: `npm --prefix gateway test` still passes the existing `retrieve` tests (22 of 23 on Windows; the symlink test is a known machine limit).
- [x] 2.2 Add offline tests to `gateway/tests/workspace.test.js`: sources under the limit return every chunk; one short and two long sources over the limit return passages from all three, including the first and last chunk of each long one; the result is within both limits; every passage satisfies `content.slice(start, end) === excerpt`; numbers run 1, 2, 3… in reading order; the same input gives the same result twice. Verify: `npm --prefix gateway test` passes them.

## 3. API

- [x] 3.1 In `gateway/routes/studio.js`, add `needs_chat` to the three built-ins (Email true, Presentation and Summary false) and to the columns read and returned for the user's types in `GET /studio/types` and `POST /studio/types`. Accept `needs_chat` on save: left out means true, a value that is not true or false returns 400. Verify: with the gateway running, `GET /studio/types` lists every type with `needs_chat`, and a type saved before the migration shows `true`.
- [x] 3.2 Extend the draft prompt in `POST /studio/types/draft` to return `needs_chat`, and turn any value that is not true or false into true. Verify: a draft for "an email reply to the customer" and a draft for "a one-page overview of the documents" each return a yes/no `needs_chat`.
- [x] 3.3 In `POST /studio/outputs`, look up the type first. Keep the chat path as it is. Add the sources path: no message needed, a sent `message_id` ignored, 400 "Add a source first." for a project with no source, passages from task 2.1, `grounded("OUTPUT", { format }, evidence)` with no conversation, and a saved row with an empty `message_id`. Nothing is written before the model call succeeds. Verify: with the gateway running, a Summary request without `message_id` returns 201 with citations and `message_id: null`, and an Email request without `message_id` returns 400 "Select a chat answer first."
- [x] 3.4 Add an offline test: `grounded` with spread passages and no conversation, with the model faked as in the existing tests, keeps only the cited passages and rejects a reference number that was not given. Verify: `npm --prefix gateway test` passes it.
- [x] 3.5 Update `gateway/tests/integration.test.js`: the case that generates a Summary from an answer uses Email, and new cases cover a Summary without `message_id`, a saved type with `needs_chat: false`, and a refused write into another user's project. Do not run the suite here; it sends paid model requests. Verify: `node --check gateway/tests/integration.test.js` passes.
- [x] 3.6 Update `docs/specs/workspace.md`: the `output_types` and `outputs` rows, the four studio rows of the API table, the "Output generation" paragraph (both ways of building an output, the two limits), "migrations 001 to 007", and the verification list. Verify: every studio call in the table matches what the route now accepts and returns.

## 4. Frontend

- [x] 4.1 In `frontend/src/api/client.js`, let `generate` leave `message_id` out. In `OutputPanel.jsx`, take `hasSources`, unlock a tile by the rule in design.md, decision 6, send `message_id` for a chat type only, show the kind label on each tile, and use the four hint texts. Pass `hasSources` from `JobWorkspacePage.jsx`. Add the label style to `index.css` following M07. Verify: `npm --prefix frontend run build` succeeds.
- [x] 4.2 In `Creator.jsx`, add the **Needs a chat answer** checkbox with its help line to the draft step, starting at the drafted value and sent by **Save type**. Verify: `npm --prefix frontend run build` succeeds.
- [x] 4.3 Update `docs/specs/design.md` (Outputs and Creator rows) and `docs/specs/prd.md` (steps 5 and 6, the "Choose a tile after chat" row, and the note that a chat summary is now a type the user creates). Verify: both files describe what the app now does and no longer say that every tile needs a selected answer.

## 5. Whole-flow checks in the running app

- [x] 5.1 Sources without chat: in a project with sources and an empty conversation, Summary and Presentation can be picked and Email is locked with the hint. A generated Summary opens in the window, and a reference number opens the source text with the passage highlighted.
- [x] 5.2 Chat is ignored: after a question about one source only, a new Summary covers all sources. Email from the selected answer works as before.
- [x] 5.3 The creator flow from start to end, twice: one type with **Needs a chat answer** off and one with it on. Each tile locks and generates as its kind says, and keeps its kind after a reload.
- [x] 5.4 Populated Jobbook data: on a migrated project, an output saved before this change opens with its citations, and a type created before this change is a chat type and still generates from a selected answer.
- [x] 5.5 Source isolation and removal: remove a source, generate a Summary, and confirm no citation points to the removed source. Confirm a type saved in one project is absent from another.
- [x] 5.6 Long sources: on the largest demo project, generate a Presentation. Confirm it finishes within the model timeout, that citations come from every source, and that a two-digit reference number fits its pill in the window, in a slide and in the print preview.
- [x] 5.7 Run `openspec validate --all` from the repository root, `npm --prefix gateway test` and `npm --prefix frontend run build`. All pass.

## 6. After review (2026-12-07)

- [x] 6.1 Keep the passages within 60 when several short sources sit beside a long one: take the extra places back from the source with the most. Add an offline test that fails without the fix. Verify: `npm --prefix gateway test` passes it.
- [x] 6.2 Refuse `needs_chat: null` on `POST /studio/types` with 400, as `docs/specs/workspace.md` says. Add the case to `gateway/tests/integration.test.js`. Verify: `node --check gateway/tests/integration.test.js` passes. Run live in task 6.6.
- [x] 6.3 Owner's decision: the chat's chunking settings do not limit what a sources output reads. `spread` cuts its own passages of up to 1,000 characters with no overlap and takes no settings; the route passes none. Update the offline tests, design.md decision 4, the spec and `docs/specs/workspace.md`. Verify: `npm --prefix gateway test` passes, and a 36,000-character source is read whole.
- [x] 6.4 Add the deny rule for migration 007 to `.claude/settings.json` and correct the test count in `gateway/CLAUDE.md`.
- [x] 6.5 Check in the running app that a Summary and a Presentation on the largest demo project still finish within the model timeout with the new passages, and that their citations open the right text. Done on 2026-12-07 on the project with three video transcripts (about 157,000 characters): Presentation in 23 seconds, Summary in 15 seconds, citations from all three sources, every citation an exact piece of its source, reference numbers up to 59 fitting their pills.
- [x] 6.6 Run the live suite (`node tests/integration.test.js` in `gateway/`) with the owner's go-ahead. The first run stopped early: the suite still expected a source without the `url` field that YouTube sources added. After correcting that expectation, 46 of 46 pass.
- [x] 6.7 After the second review: share the 60 places by each source's length in characters, as design.md says, not by its number of passages. Add an offline test with a table of short rows beside a long document. Say in the spec and in `docs/specs/workspace.md` that the limit is 60 passages. Verify: `npm --prefix gateway test` passes. This step came after the live run in 6.6 and is covered by the offline tests only.

## Workflow follow-up

- Run the `reviewer` subagent on the diff before committing.
- Archive the change after review, so `openspec/specs/output-generation/spec.md` is created.
