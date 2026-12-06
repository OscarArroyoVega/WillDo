# Workspace contract

## Persistence and migration

The client SDK manages Supabase sign-in. Express checks the bearer token and loads the project under the user's row-level security policies. All paths below start at `/api/jobs/:jobId`. “Job” is the persisted name of a project. Apply migrations 001 to 006 in order. Existing IDs and URLs remain valid. Missing section metadata means one plain-text source; a legacy citation with only a title and source ID opens the surviving source.

| Data | Ownership and lifetime |
| --- | --- |
| jobs | Existing project and owner. Creation, renaming, deletion and listing retain their routes. Also holds the chat settings (migrations 005 and 006): the picked chat model, the chunking method and its options (chunk size, overlap, topic sensitivity, number of chunks), and the time the conversation was last cleared. Empty means the server default and never cleared. |
| sources | Single project snapshot. Text plus section offsets, provenance labels, an optional catalog connection ID, and an optional `url` back to the original (set for YouTube videos). Source deletion removes future access for retrieval. |
| messages | Ordered question/answer pairs. A database function commits both rows together after successful generation. Each new answer stores its own numbered evidence. Clearing the conversation deletes nothing, because saved outputs belong to the answers they were made from: messages up to the clearing time are no longer listed, sent to the chat model or used for a new output. |
| output_types | Project-specific name and format instructions. The server supplies four additional built-ins. Drafts remain unsaved until confirmed. |
| outputs | Project, selected answer, format label, rendered Markdown, cited evidence and creation time. Reloading the workspace restores them. |

## API

| Method and suffix | Input | Result |
| --- | --- | --- |
| GET /connections | — | Available catalog entries with id, title, kind and scope. |
| POST /connections | `{approved:true, connector_id}`, `{approved:true,title,files:[{locator,text}]}` or `{approved:true,youtube:{url}}` (add `transcript` to supply the text by hand) | 201 source snapshot; 200 for a previously approved catalog entry. A YouTube video already in the project returns 409. A video without captions returns 400 `no_captions`; a transcript YouTube will not provide returns 502. |
| GET /sources, POST /sources | Legacy paste/upload contract | List or add a source. GET /sources/:id returns full text; DELETE removes it. |
| GET /messages | — | Ordered history with per-answer citations. |
| POST /messages | `{content}` | 201 with user_message and assistant_message. Reject empty projects. Uses the project's chat model and chunking strategy; the request cannot set them. |
| GET /chat | — | `{models, model, chunking}`. `models` is the menu as `{id,label,group}`; `model` is the id this project uses. `chunking` holds `methods` as `{id,label,note,params}`, where `params` names the settings that method uses (`size`, `overlap`, `sensitivity`); the allowed `sizes`, `overlaps`, `sensitivities` (as `{id,label}`) and `passages`; and this project's `value` as `{method,size,overlap,sensitivity,passages}`. |
| PUT /chat | `{model}`, `{chunking:{method,size,overlap,sensitivity,passages}}` (any of the five) or both | The saved settings, same shape as GET. A value that is not on the server's lists returns 400 and nothing is saved. |
| POST /chat/clear | — | 204. The conversation starts again; see messages above. |
| GET /studio/types | — | Built-ins plus project types. |
| POST /studio/types/draft | `{brief}` | Editable title and instructions suggested by the creator model. |
| POST /studio/types | `{title,instructions}` | 201 saved project type. Duplicate name returns 400. |
| GET /studio/outputs | — | Saved artifacts, newest first. |
| POST /studio/outputs | `{type_id,message_id}` | 201 saved artifact generated from the conversation ending at the chosen assistant turn. |
| GET /export | Optional message_id | Legacy chat-answer Markdown download. The studio downloads Markdown with an excerpt list or PowerPoint with cited speaker notes. |

Errors carry `{error,message}`. Invalid input uses 400, unauthenticated requests 401, inaccessible projects or records 404. Connection races can return 409. Upstream read/model errors return 502 and missing model configuration returns 503.

## Retrieval and routing

Cut each approved section into chunks according to the project's chunking settings (`gateway/lib/chunking.js`). There are six methods: fixed size (windows that overlap), by sentence (whole sentences packed up to the size, overlapping), by paragraph, recursive (paragraph breaks first, then lines, sentences and words), by document structure (one chunk per Markdown heading, on top of the sections a source already has: files, rows, transcript sections), and by topic (a new chunk where the wording shifts between neighbouring sentences; it compares words, not meanings, so it only approximates semantic chunking). Each method has its own settings. All six have a chunk size (300 to 4,000 JavaScript string units; default 1,000): the exact length for fixed size, a limit for the others. Fixed size and by sentence also have an overlap (0 to 50%; default 20%). By topic also has a sensitivity (low, medium or high; default medium): how small a shift in wording starts a new chunk. A setting a method does not list has no effect on it. One setting belongs to every method: how many chunks go to the model (4 to 20; default 12). The default method is fixed size. Every chunk is an exact piece of the source. Rank by lexical overlap with the question and preceding user question. Supply that number of chunks and ten recent turns to the chat model. Each evidence item has a numeric marker, project source ID, label, file/row locator, exact start/end and excerpt. Validate returned markers against that request's evidence before saving. A marker verifies the link; claim accuracy still requires checking the passage.

Output generation uses up to ten conversation turns ending at the selected answer. It checks their cited excerpts against sources that remain in the project. Removing a source preserves historical artifacts. New output requests require evidence from the selected answer. The creator receives only the format brief. Model calls go to Anthropic's Claude through the official SDK, except a chat answer from a picked OpenRouter model. The Anthropic key and model choices are read only in Express. Chat, output and creator share `ANTHROPIC_MODEL` (default `claude-opus-5-5`) or use separate owner-set model names. For the chat only, the user can pick a model in the chat settings. The menu is built on the server: the Anthropic models listed in `gateway/lib/claude.js` (Claude Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5, plus the owner's chat model if it is not among them), called directly, and then every text model OpenRouter lists, when the server has `OPENROUTER_API_KEY`. OpenRouter's list is public and is fetched without a key, at most every six hours. A picked OpenRouter model is called through OpenRouter (`gateway/lib/openrouter.js`), so the question and the retrieved chunks go to OpenRouter and to the provider of that model. The owner's model is the default. The browser sends an id from the menu; any other value is refused, and a saved id that can no longer be used falls back to the default. Outputs and the creator always use Anthropic. New answers are saved with the engine name `anthropic` (migration 004), or `openrouter` when the chat model came from OpenRouter.

## Verification

Run the offline connector/grounding tests and the client production build. With a dedicated Supabase test project and an Anthropic API key, run the live integration suite described in the README. Check that selecting an earlier answer excludes later facts, citation links show the correct row or file, and a type saved in one project is absent from another.
