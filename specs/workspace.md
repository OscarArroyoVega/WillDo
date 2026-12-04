# Workspace contract

## Persistence and migration

The client SDK manages Supabase sign-in. Express checks the bearer token and loads the project under the user's row-level security policies. All paths below start at `/api/jobs/:jobId`. “Job” is the persisted name of a project. Apply migrations 001 and 002 in order. Existing IDs and URLs remain valid. Missing section metadata means one plain-text source; a legacy citation with only a title and source ID opens the surviving source.

| Data | Ownership and lifetime |
| --- | --- |
| jobs | Existing project and owner. Creation, renaming, deletion and listing retain their routes. |
| sources | Single project snapshot. Text plus section offsets, provenance labels and an optional catalog connection ID. Source deletion removes future access for retrieval. |
| messages | Ordered question/answer pairs. A database function commits both rows together after successful generation. Each new answer stores its own numbered evidence. |
| output_types | Project-specific name and format instructions. The server supplies four additional built-ins. Drafts remain unsaved until confirmed. |
| outputs | Project, selected answer, format label, rendered Markdown, cited evidence and creation time. Reloading the workspace restores them. |

## API

| Method and suffix | Input | Result |
| --- | --- | --- |
| GET /connections | — | Available catalog entries with id, title, kind and scope. |
| POST /connections | `{approved:true, connector_id}` or `{approved:true,title,files:[{locator,text}]}` | 201 source snapshot; 200 for a previously approved catalog entry. |
| GET /sources, POST /sources | Legacy paste/upload contract | List or add a source. GET /sources/:id returns full text; DELETE removes it. |
| GET /messages | — | Ordered history with per-answer citations. |
| POST /messages | `{content}` | 201 with user_message and assistant_message. Reject empty projects. |
| GET /studio/types | — | Built-ins plus project types. |
| POST /studio/types/draft | `{brief}` | Editable title and instructions suggested by the creator model. |
| POST /studio/types | `{title,instructions}` | 201 saved project type. Duplicate name returns 400. |
| GET /studio/outputs | — | Saved artifacts, newest first. |
| POST /studio/outputs | `{type_id,message_id}` | 201 saved artifact generated from the conversation ending at the chosen assistant turn. |
| GET /export | Optional message_id | Legacy chat-answer Markdown download. The studio downloads Markdown with an excerpt list or PowerPoint with cited speaker notes. |

Errors carry `{error,message}`. Invalid input uses 400, unauthenticated requests 401, inaccessible projects or records 404. Connection races can return 409. Upstream read/model errors return 502 and missing model configuration returns 503.

## Retrieval and routing

Split each approved section into overlapping passages of up to 1,050 JavaScript string units. Rank by lexical overlap with the question and preceding user question. Supply at most 12 passages and ten recent turns to the chat model. Each evidence item has a numeric marker, project source ID, label, file/row locator, exact start/end and excerpt. Validate returned markers against that request's evidence before saving. A marker verifies the link; claim accuracy still requires checking the passage.

Output generation uses up to ten conversation turns ending at the selected answer. It checks their cited excerpts against sources that remain in the project. Removing a source preserves historical artifacts. New output requests require evidence from the selected answer. The creator receives only the format brief. OpenRouter credentials and model choices are read only in Express. Chat, output and creator can share an owner-set default or use separate owner-set model slugs.

## Verification

Run the offline connector/grounding tests and the client production build. With a dedicated Supabase test project and configured OpenRouter model, run the live integration suite described in the README. Check that selecting an earlier answer excludes later facts, citation links show the correct row or file, and a type saved in one project is absent from another.
