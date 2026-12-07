# WillDo · product requirements

## Outcome

A project owner can trace a claim to the exact passage or database row, then turn the conversation into a shareable document without repeating the research. A bid manager can combine a tender folder with approved supplier records, ask which requirements are covered, check the references, and prepare a decision brief.

## The project loop

1. Create or reopen a private project. See its sources, conversation and outputs together.
2. Under **Add a source**, pick a source type. Paste text, upload a document, choose a local folder, add a YouTube video from its link, or select an owner-published connection. Review its scope and approve the import for this project. Cancel closes the form without importing.
3. Ask a question. Read the answer and follow numbered references to the evidence. When the evidence is insufficient, the assistant says so.
4. Continue the conversation. The latest answer is selected by default. Select an earlier answer to use the conversation up to that point. **Settings** in the chat bar holds, for this project, the model (Anthropic's, or any model offered through OpenRouter) and the chunking strategy: the method used to cut sources into chunks, the chunk size, the overlap and how many chunks go to the model. **Clear** starts the conversation again: the model no longer sees the earlier turns, and sources and saved outputs stay.
5. Choose an output. Each tile says what it is built from. **Presentation** and **Summary** are built from the sources: they read every source in the project, need no conversation and ignore the chat. **Email** is built from the selected chat answer, so it needs one. The saved artifact opens in a large window over the workspace. Review it there, then copy it, print it or download Markdown. A printed copy ends with the numbered source passages, and the browser's print dialog can save it as a PDF. A presentation is shown as slides. Presentations download as editable PowerPoint slides with source passages in speaker notes.
6. Choose **New output**, describe the document and its audience, review the agent's draft, edit it and save. The draft includes **Needs a chat answer**: off means the type reads the sources, on means it uses the selected chat answer. For a summary of one chat answer, create a type with it on. The new tile is available in this project after reload.

## Release acceptance

| Scenario | Expected result |
| --- | --- |
| Upgrade an existing workspace | The same login and project URL open its sources and chat. Older citations open the source if it is still available. |
| Cancel a folder or connection | The project source list and chat evidence stay unchanged. Another project must approve its own import. |
| Approve a remote source | Only the configured scope is imported. A read or size failure leaves no partial source. |
| Verify a claim | A reference shows its source, file or row locator, and retrieved text. Old answers retain their saved evidence after source removal. |
| Choose a sources tile, with or without chat | A separate artifact is saved, built from every source in the project and linked to no answer. With long sources it reads passages spread across every source. |
| Choose a chat tile after chat | A separate artifact is saved against the selected answer. Chat remains available. Without a selected answer the tile is locked. |
| Create a type | Drafting, saving and generating are separate actions. The type stays private to this project. |
| Claude is unavailable | The operation reports an error. A failed model call saves no chat turn, artifact or draft. |
| Open another user's project | Project reads and writes return 404. The chat offers only the models and chunking settings the server lists, by name; the client holds no model names of its own and no connector credentials. |

## Boundaries for this release

Sources are explicit snapshots. Refresh a snapshot by removing it and approving a fresh import. Folders support UTF-8 Markdown, plain text and CSV. Database imports support a configured SQLite table or PostgreSQL table/view, including hosted Postgres. Cloud folder access supports S3 prefixes and filesystem mounts. YouTube videos are added from their link when they are public and have captions; a pasted transcript covers the rest. Website links and Google Drive are future work. Real-time sync, collaborative editing, and provider-specific Drive OAuth are future work.
