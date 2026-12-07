# Design

## Context

See proposal.md for the reason. The facts that shape the approach:

- `POST /studio/outputs` in `gateway/routes/studio.js` refuses a request without `message_id`. It loads up to ten chat turns ending at that answer, collects the passages those turns cited, and sends the conversation and up to 12 passages to the model through `grounded("OUTPUT", …)`.
- `grounded` in `gateway/lib/answerEngine.js` checks every reference number the model returns against the passages it was given, and fails the request otherwise. It works with any list of passages.
- `retrieve` in the same file cuts sources into chunks with the project's chunking settings and ranks them by the words they share with a question. A sources output has no question, so ranking has nothing to work with.
- In `gateway/migrations/002_workspace.sql`, `outputs.message_id` is `not null`, and the row-level security check on `outputs` only allows a row whose message belongs to the same project. `output_types` has `title` and `instructions` only.
- The three built-in types are a constant in `studio.js`. Types the user creates are rows in `output_types`.
- In the frontend, `OutputPanel.jsx` disables every tile while no answer is selected. No frontend code reads `message_id` from a saved output.
- A project holds at most ten sources (a database trigger).
- `gateway/` holding this logic is exception 2 in `docs/adr/0001-repo-structure.md`. This change adds to `answerEngine.js`, which that exception already lists.
- Offline tests (`npm --prefix gateway test`) can test pure functions and `grounded` with a faked model. They cannot reach the database. Routes are covered only by the live suite, which is run on request.

## Goals / Non-Goals

**Goals:**

- One clear rule per type: it is built from a chat answer, or from the sources.
- A sources output that is grounded the same way as every other output: numbered passages, exact positions, references checked before saving.
- Old outputs, old custom types and existing links keep working with no data rewrite.

**Non-Goals:**

- Picking which sources an output reads. It reads all of them.
- A type that can work both ways, or a choice at the moment of generating.
- Changing how a chat output or a chat answer is built.
- Summarising each source with its own model call before writing the output.
- Changing the chat column. "Selected for outputs" and **Use for outputs** stay as they are. They now matter for chat types only.

## Decisions

### 1. One yes/no field, `needs_chat`

The same name is used in the database column, the API and the frontend. `true` means built from a chat answer. `false` means built from the sources. The built-ins are set in the constant in `studio.js`: Email `true`, Presentation and Summary `false`.

One rule covers every place where the value is missing: **unknown means it needs a chat answer.** That is the database default, the API default when a save request leaves the field out, and the fallback when the drafting agent returns no usable value. So an old type, an old client and a bad draft all behave as today.

Alternative considered: a text field such as `basis: "chat" | "sources"`. It would leave room for a third kind, but the owner ruled out a type that works both ways, and a yes/no value maps directly to the switch in the form.

### 2. Migration `007_outputs_from_sources.sql`

Safe to run more than once, and safe on a database with data:

- `alter table output_types add column if not exists needs_chat boolean not null default true`. Existing types become chat types, as the owner decided.
- `alter table outputs alter column message_id drop not null`. Existing rows keep their message.
- Replace the `project_owner` policy on `outputs`. Reading stays limited to the owner's projects. Writing is allowed when the project is the owner's, and the message is either empty or a message of that same project. Today's check requires a message, so it would refuse every sources output.
- `notify pgrst, 'reload schema'`, as the earlier migrations do.

The foreign key `message_id … on delete cascade` stays. Messages are never deleted by the app today (clearing only hides them), so nothing changes for old outputs.

### 3. API

Paths do not change.

| Call | Change |
| --- | --- |
| `GET /studio/types` | Every type carries `needs_chat`. |
| `POST /studio/types/draft` | Returns `{title, instructions, needs_chat}`. The prompt asks the model for the extra value: `true` when the document answers or reacts to one discussion (a reply, an email about a decision), `false` when it describes the material as a whole. A value that is not `true` or `false` becomes `true`. |
| `POST /studio/types` | Accepts `needs_chat`. Left out means `true`. A value that is not a yes/no value returns 400. |
| `POST /studio/outputs` | The type is looked up first. For a chat type the rest is as today, including "Select a chat answer first." For a sources type `message_id` is not needed, and one that is sent is ignored. The output is saved with an empty `message_id`. A project with no source returns 400, "Add a source first." |

Ignoring a sent `message_id`, instead of refusing it, means a browser tab that still runs the old frontend keeps working after the gateway is updated.

### 4. Evidence for a sources output: spread, not ranked

A new pure function in `answerEngine.js` (working name `spread`) takes the project's sources and returns numbered passages in the same shape `retrieve` returns. The chunk-cutting loop inside `retrieve` is shared by both, so a passage is an exact piece of a source either way.

How it chooses:

1. Cut every source into passages of up to 1,000 characters, with no overlap. Keep them in reading order: sources in the order they were added, then from the start of each source to its end.
2. If there are at most 60 passages, use all of them. The whole text is read.
3. Otherwise share out the 60 places between the sources in proportion to their length in characters, with at least one place each. Length, not number of passages: a table of many short rows has many passages for little text and would otherwise crowd out a long plain document. If "at least one" hands out more than 60 places, take the extra ones back from the source with the most. In each source take passages at even steps from the first to the last.
4. Number the passages 1, 2, 3… in reading order.

So one output reads at most 60 passages and 60,000 characters. The passage size and the 60 places are constants on the server. A request cannot set them.

The chat's chunking settings have no effect on a sources output (decided with the owner on 2026-12-07, after review). Those settings are tuned for answering one question. If a sources output used them, a small chunk size would shrink what it reads: at 300 characters, 60 chunks hold only 18,000 characters. The first version of this change did use them, with a separate limit of 60,000 characters for large chunks. With a fixed passage size that second limit follows from the first and is no longer checked on its own.

The choice depends only on the sources, so the same project gives the same passages every time, and offline tests can check it.

Alternatives considered:

- Rank chunks against the type's format instructions. The instructions talk about headings and bullets, not about the subject, so the ranking would be noise.
- Summarise each source with its own model call, then write the output from the summaries. A summary cannot be cited by exact position, so grounding would break. It also multiplies cost and time.
- Always send every source whole. Ten long sources would pass the 110-second model timeout and cost far more.

### 5. The model call

`grounded("OUTPUT", { format: type.instructions }, evidence)`, with no `conversation` key. The system rules and the reference check are the ones every output uses. If the model answers that the evidence is not enough, the request returns 400 with "The sources do not support this output.", as today. Nothing is written before the model call succeeds.

### 6. Frontend

- `JobWorkspacePage.jsx` passes `hasSources` to `OutputPanel` (it already passes it to the chat).
- A tile can be picked when nothing is being generated, the project has a source, and, for a chat type, an answer is selected. `generate` sends `message_id` for a chat type only.
- Each tile shows its kind as a small uppercase label at the top right, beside the icon: **Sources** or **Chat**. The label goes at the top because the name at the bottom can run to four lines for a type the user created.
- The hint under the tiles, in this order: "Generating output…"; no source: "Add a source to unlock outputs."; sources but no answer: "Sources types are ready. Chat types need a chat answer."; otherwise: "Sources types read every source. Chat types use the selected answer."
- `Creator.jsx`: in the draft step, under the format instructions, a checkbox **Needs a chat answer** with one line of help: "Off: built from every source in the project. On: built from the chat answer you select." It starts at the value the draft returned. It is part of what **Save type** sends.

### 7. Documents that change with the code

- `docs/specs/workspace.md`: the `output_types` and `outputs` rows, the four studio rows of the API table, the "Output generation" paragraph, "Apply migrations 001 to 007", and the verification list.
- `docs/specs/prd.md`: steps 5 and 6, and the acceptance row "Choose a tile after chat".
- `docs/specs/design.md`: the Outputs row (which tiles are locked, the label, the hint) and the Creator row (the checkbox).

## Risks / Trade-offs

- [Summary and Presentation stop following the chat] → This is the owner's decision. A user who wants a summary of one answer can create a type with **Needs a chat answer** on. Say so in the PRD step.
- [A sources output over the limit reads only part of each source, and does not say so] → The limit is generous (about 10,000 words), passages come from every part of every source, and every claim still links to the passage it came from. A later change could show "read 60 of 240 passages" in the window. That would add a requirement, so it is left out here on purpose.
- [A source split into many short parts (files, rows, transcript sections) gives at least one passage per part] → Such a project can reach 60 passages with less than 60,000 characters, and then part of it is left unread. The same happens on a small scale with plain sources, because the last passage of each is usually short: nine sources of 6,001 characters make 63 passages. This comes from how the source is stored, not from a setting. Left as it is; joining short parts into one passage would need a citation that names several locators.
- [More text per request than a chat output] → Bounded by the two constants. Check time and cost with the live run on the largest demo project before release.
- [Reference numbers can now reach 60] → The pill is 18px wide and was drawn for small numbers. Check a two-digit number in the window, in a slide and on paper.
- [Replacing a row-level security policy] → Write it so the project check is in both the read and the write rule. Check with the live suite that a user cannot save an output into another user's project, with and without a message.
- [The drafting agent suggests the wrong kind] → The user sees the checkbox before saving and can change it. A missing value falls back to "needs a chat answer".
- [New frontend against an old gateway] → Summary without `message_id` would be refused. Deploy in the order below.

## Migration Plan

1. Apply migration 007 (`npm run migrate` in `gateway/`). It writes to the database in `gateway/.env`, so ask the owner first.
2. Deploy the gateway.
3. Deploy the frontend bundle.

To roll back, deploy the previous gateway and bundle. The migration can stay: the old code ignores the new column, and a sources output saved in the meantime still lists and opens, because nothing reads its `message_id`.
