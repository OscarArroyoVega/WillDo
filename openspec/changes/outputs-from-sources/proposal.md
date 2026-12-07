# Proposal

## Why

Today every output needs a selected chat answer. All tiles stay locked until the user asks a question, and a Summary or Presentation covers only what the chat happened to discuss. But only some outputs are about the conversation. An email is. A summary or a slide deck of the project's sources is not: the user should be able to add sources and make one straight away.

## What Changes

- Every output type now says what it is built from: **a chat answer** or **the sources**.
- **Summary** and **Presentation** are built from the sources. They read all sources in the project and ignore the chat, even when an answer is selected. **BREAKING** for users: today they are built from the conversation up to the selected answer.
- **Email** still needs a selected chat answer and works as today.
- A tile for a sources type is unlocked as soon as the project has one source. A tile for a chat type is unlocked when an answer is selected, as today. Each tile shows which kind it is.
- The **New output** form gets a **Needs a chat answer** switch. The drafting agent suggests a value and the user can change it before saving.
- Types the user created before this change keep needing a chat answer.
- A sources output cites numbered passages like any other output. When the sources are too long to read in full, it reads passages spread across every source.
- Clearing the conversation has no effect on a sources output, because none of it comes from the chat.

Decided with the owner on 2026-12-06:

- A sources output reads all sources in the project. There is no way to pick some sources and leave out others.
- Summary and Presentation are always built from the sources. They do not switch to the chat when an answer is selected.
- Types the user creates carry the switch. Older ones keep needing a chat answer.

## Capabilities

### New Capabilities

- `output-generation`: what each output type is built from (a selected chat answer or the project's sources), when a type can be used, how the user sets this for a type they create, and what evidence a generated output cites.

### Modified Capabilities

None. `openspec/specs/` holds only `repo-structure`, and this change does not touch the layout. The change `open-output-in-window` (not archived yet) adds `saved-outputs`, which covers opening, printing and downloading a saved output. Nothing there changes.

## Impact

- **Database:** a new migration, `gateway/migrations/007_*.sql`. `output_types` gets a yes/no column for "needs a chat answer", set to yes for existing rows. `outputs.message_id` may be empty, and the row-level security check on `outputs` is replaced so that a row with no message is still limited to the owner's project. Existing outputs and their links to answers are unchanged.
- **API:** `GET /studio/types`, `POST /studio/types/draft` and `POST /studio/types` carry the new field. `POST /studio/outputs` no longer needs `message_id` for a sources type. Paths stay the same.
- **Gateway:** `gateway/routes/studio.js` (the built-in types, the draft prompt, the two ways of building an output) and `gateway/lib/answerEngine.js` (choosing passages spread across the sources). This adds logic to a file already listed under exception 2 of `docs/adr/0001-repo-structure.md`. It adds no new file and no new exception.
- **Frontend:** `frontend/src/api/client.js`, `OutputPanel.jsx` (which tiles are unlocked, the label on each tile, the hint), `Creator.jsx` (the switch), `JobWorkspacePage.jsx` (tells the panel whether the project has sources), `index.css`.
- **Docs:** `docs/specs/workspace.md` (data table, API table, the output generation paragraph, verification), `docs/specs/prd.md` (steps 5 and 6, the "Choose a tile after chat" row), `docs/specs/design.md` (the Outputs and Creator rows).
- **Tests:** offline tests in `gateway/tests/workspace.test.js` for choosing passages. The live suite `gateway/tests/integration.test.js` generates a Summary from an answer today, so that case moves to Email and a sources case is added.
- **The four workflow checks:**
  - Populated Jobbook data: touched. Old outputs and old custom types must keep working after the migration.
  - Source isolation: touched. A sources output must read only this project's sources.
  - Grounding: touched. A sources output takes its evidence in a new way, and every citation must still be an exact piece of a source.
  - The creator flow: touched. The form gains a field, and a new type must generate both ways.
- **Cost:** a sources output can send more text to the model than a chat output does. The limit is set on the server (see design.md).
