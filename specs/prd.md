# WillDo · product requirements

## Outcome

A project owner can trace a claim to the exact passage or database row, then turn the conversation into a shareable document without repeating the research. A bid manager can combine a tender folder with approved supplier records, ask which requirements are covered, check the references, and prepare a decision brief.

## The project loop

1. Create or reopen a private project. See its sources, conversation and outputs together.
2. Open **Add source**. Paste text, upload a document, choose a local folder, or select an owner-published connection. Review its scope and approve the import for this project. Cancel closes the form without importing.
3. Ask a question. Read the answer and follow numbered references to the evidence. When the evidence is insufficient, the assistant says so.
4. Continue the conversation. The latest answer is selected by default. Select an earlier answer to use the conversation up to that point.
5. Choose **Executive summary**, **Presentation**, **Summary**, or **Email**. Review the saved artifact, copy it or download Markdown. Presentations download as editable PowerPoint slides with source passages in speaker notes.
6. Choose **+ New type**, describe the document and its audience, review the agent's draft, edit it and save. The new tile is available in this project after reload.

## Release acceptance

| Scenario | Expected result |
| --- | --- |
| Upgrade an existing workspace | The same login and project URL open its sources and chat. Older citations open the source if it is still available. |
| Cancel a folder or connection | The project source list and chat evidence stay unchanged. Another project must approve its own import. |
| Approve a remote source | Only the configured scope is imported. A read or size failure leaves no partial source. |
| Verify a claim | A reference shows its source, file or row locator, and retrieved text. Old answers retain their saved evidence after source removal. |
| Choose a tile after chat | A separate artifact is saved against the selected answer. Chat remains available. |
| Create a type | Drafting, saving and generating are separate actions. The type stays private to this project. |
| OpenRouter is unavailable | The operation reports an error. A failed model call saves no chat turn, artifact or draft. |
| Open another user's project | Project reads and writes return 404. The client exposes no model picker or connector credentials. |

## Boundaries for this release

Sources are explicit snapshots. Refresh a snapshot by removing it and approving a fresh import. Folders support UTF-8 Markdown, plain text and CSV. Database imports support a configured SQLite table or PostgreSQL table/view, including hosted Postgres. Cloud folder access supports S3 prefixes and filesystem mounts. Real-time sync, collaborative editing, and provider-specific Drive OAuth are future work.
