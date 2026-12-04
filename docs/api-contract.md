# API contract

_Sprint Zero build. Stack: Express + Supabase. Level: MVP._

## Auth

All user-facing auth (sign up, log in, log out, password reset) is handled client-side via `@supabase/supabase-js`. The Express backend does not expose `/auth/*` routes.

Protected endpoints require an `Authorization: Bearer <token>` header. The token is the Supabase session access token. Express middleware validates it against Supabase's JWKS. Invalid or expired tokens return `401 Unauthorized` with this body:

```json
{ "error": "unauthorized", "message": "Invalid or expired token." }
```

Every entity is scoped to the authenticated user by `user_id`. List endpoints return only the current user's records. Ownership is checked on every read and write. A record that belongs to another user is treated as not found (`404`).

## Base URL

`http://localhost:3101/api` (development). Production URL is environment-configured.

The frontend runs on `http://localhost:5174`. The backend allows cross-origin requests from that address.

## Entities

- `Job` — a container for one piece of work. Holds sources and a chat. Called a "notebook" in the reference product.
- `Source` — a piece of plain text the user added to a job, either pasted or read from a `.txt` or `.md` file.
- `Message` — one chat message in a job. Either a question from the user or an answer from the answer engine.

### Output styles (fixed list)

`output_style` is always one of these four values. The frontend shows the label.

| Value | Label | Shape of the answer |
|-------|-------|---------------------|
| `summary` | Summary | One or two short paragraphs of prose. |
| `bullet_points` | Bullet points | Three to seven one-line bullets. |
| `briefing_doc` | Briefing doc | Markdown with `## Overview`, `## Key points` (bullets), and `## What to do next` (bullets). |
| `faq` | FAQ | Three to five question-and-answer pairs. Each question is a `###` heading with the answer as a paragraph below it. |

### Limits

- A job holds at most 10 sources.
- A source's `content` is at most 50,000 characters.
- A `title` is 1 to 200 characters after trimming.
- A chat question (`content`) is 1 to 4,000 characters after trimming.
- The backend accepts JSON request bodies up to 1 MB.

## Endpoints

### GET /health

**Purpose:** Confirms the server is up and says which answer engine is active.
**Auth:** public
**Request body:** none
**Response:** `200 OK`

```json
{ "status": "ok", "engine": "builtin" }
```

**Notes:** `engine` is `"claude"` when `ANTHROPIC_API_KEY` is set in the server environment, otherwise `"builtin"`.

---

### GET /jobs

**Purpose:** List the current user's jobs.
**Auth:** required
**Request body:** none
**Response:** `200 OK`

```json
[
  {
    "id": "7d2f6c1e-4b8a-4f0e-9a3d-2c5e8f1b6a90",
    "title": "Riverside Council cleaning tender",
    "output_style": "briefing_doc",
    "source_count": 2,
    "created_at": "2026-11-24T09:12:44Z",
    "updated_at": "2026-12-01T16:03:10Z"
  },
  {
    "id": "b41c9e77-2f35-4c6a-8d19-6e0a3f7c2d58",
    "title": "Checkout research, June",
    "output_style": "bullet_points",
    "source_count": 3,
    "created_at": "2026-11-18T13:40:02Z",
    "updated_at": "2026-11-20T10:21:37Z"
  }
]
```

**Notes:** Ordered by `updated_at`, newest first. Returns `[]` when the user has no jobs.

---

### POST /jobs

**Purpose:** Create a job.
**Auth:** required
**Request body:**

```json
{ "title": "Riverside Council cleaning tender" }
```

**Response:** `201 Created`

```json
{
  "id": "7d2f6c1e-4b8a-4f0e-9a3d-2c5e8f1b6a90",
  "title": "Riverside Council cleaning tender",
  "output_style": "summary",
  "source_count": 0,
  "created_at": "2026-11-24T09:12:44Z",
  "updated_at": "2026-11-24T09:12:44Z"
}
```

**Notes:** `title` is required. A new job always starts with `output_style` set to `"summary"`. A missing or empty `title` returns `400` with `validation_error`.

---

### GET /jobs/:jobId

**Purpose:** Get one job.
**Auth:** required
**Request body:** none
**Response:** `200 OK` with a single job object, same shape as in `GET /jobs`.

```json
{
  "id": "7d2f6c1e-4b8a-4f0e-9a3d-2c5e8f1b6a90",
  "title": "Riverside Council cleaning tender",
  "output_style": "briefing_doc",
  "source_count": 2,
  "created_at": "2026-11-24T09:12:44Z",
  "updated_at": "2026-12-01T16:03:10Z"
}
```

**Notes:** Returns `404` with `not_found` if the job does not exist or belongs to another user.

---

### PUT /jobs/:jobId

**Purpose:** Rename a job, change its output style, or both.
**Auth:** required
**Request body:** one or both fields.

```json
{ "title": "Riverside Council tender, final", "output_style": "faq" }
```

**Response:** `200 OK` with the updated job object, same shape as `GET /jobs/:jobId`.

```json
{
  "id": "7d2f6c1e-4b8a-4f0e-9a3d-2c5e8f1b6a90",
  "title": "Riverside Council tender, final",
  "output_style": "faq",
  "source_count": 2,
  "created_at": "2026-11-24T09:12:44Z",
  "updated_at": "2026-12-02T08:45:19Z"
}
```

**Notes:** Fields that are left out stay unchanged. An `output_style` outside the fixed list, an empty `title`, or a body with neither field returns `400` with `validation_error`. Sets `updated_at` to now.

---

### DELETE /jobs/:jobId

**Purpose:** Delete a job and everything in it.
**Auth:** required
**Request body:** none
**Response:** `204 No Content`
**Notes:** Also deletes the job's sources and messages. Returns `404` with `not_found` if the job does not exist or belongs to another user.

---

### GET /jobs/:jobId/sources

**Purpose:** List the sources in a job.
**Auth:** required
**Request body:** none
**Response:** `200 OK`

```json
[
  {
    "id": "c9a1e2d4-5b6f-4a7c-8e90-1f2a3b4c5d6e",
    "job_id": "7d2f6c1e-4b8a-4f0e-9a3d-2c5e8f1b6a90",
    "title": "Tender specification v2",
    "kind": "text",
    "file_name": null,
    "char_count": 18432,
    "preview": "Riverside Council invites tenders for the provision of daily cleaning services across 14 civic buildings for a three-year term starting 1 April 2027. Bidders must hold ISO 9001 certification and",
    "created_at": "2026-11-24T09:15:02Z"
  },
  {
    "id": "e3f4a5b6-7c8d-4e9f-a0b1-2c3d4e5f6a7b",
    "job_id": "7d2f6c1e-4b8a-4f0e-9a3d-2c5e8f1b6a90",
    "title": "2025-harbour-trust-winning-bid.md",
    "kind": "file",
    "file_name": "2025-harbour-trust-winning-bid.md",
    "char_count": 9210,
    "preview": "# Harbour Trust cleaning contract: our response\n\nBrightwell Facilities has delivered daily cleaning for public-sector estates since 2011. Our proposal for Harbour Trust is built on three commitments",
    "created_at": "2026-11-24T09:18:47Z"
  }
]
```

**Notes:** Ordered by `created_at`, oldest first. This order sets each source's citation number (the first source is `[1]`). List items do not include `content`. `preview` is the first 200 characters of `content`. Returns `404` with `not_found` if the job does not exist or belongs to another user.

---

### POST /jobs/:jobId/sources

**Purpose:** Add a source to a job. Used for both pasted text and uploaded files (the browser reads the file and sends its text).
**Auth:** required
**Request body:**

```json
{
  "title": "Tender specification v2",
  "content": "Riverside Council invites tenders for the provision of daily cleaning services across 14 civic buildings for a three-year term starting 1 April 2027. Bidders must hold ISO 9001 certification and...",
  "kind": "text",
  "file_name": null
}
```

**Response:** `201 Created`

```json
{
  "id": "c9a1e2d4-5b6f-4a7c-8e90-1f2a3b4c5d6e",
  "job_id": "7d2f6c1e-4b8a-4f0e-9a3d-2c5e8f1b6a90",
  "title": "Tender specification v2",
  "kind": "text",
  "file_name": null,
  "char_count": 18432,
  "preview": "Riverside Council invites tenders for the provision of daily cleaning services across 14 civic buildings for a three-year term starting 1 April 2027. Bidders must hold ISO 9001 certification and",
  "content": "Riverside Council invites tenders for the provision of daily cleaning services across 14 civic buildings for a three-year term starting 1 April 2027. Bidders must hold ISO 9001 certification and...",
  "created_at": "2026-11-24T09:15:02Z"
}
```

**Notes:**

- `title` and `content` are required. `kind` is optional and defaults to `"text"`. It must be `"text"` or `"file"`. `file_name` is optional and defaults to `null`.
- `char_count` is calculated by the backend from `content`.
- Missing or empty `title` or `content`, or `content` longer than 50,000 characters, returns `400` with `validation_error`.
- If the job already has 10 sources, returns `400` with this body: `{ "error": "source_limit_reached", "message": "This job already has the maximum of 10 sources." }`
- Sets the job's `updated_at` to now.

---

### GET /jobs/:jobId/sources/:sourceId

**Purpose:** Get one source with its full text.
**Auth:** required
**Request body:** none
**Response:** `200 OK` with a full source object, same shape as the `POST /jobs/:jobId/sources` response (includes `content`).
**Notes:** Returns `404` with `not_found` if the job or source does not exist or belongs to another user.

---

### DELETE /jobs/:jobId/sources/:sourceId

**Purpose:** Remove a source from a job.
**Auth:** required
**Request body:** none
**Response:** `204 No Content`
**Notes:** Earlier messages that cited this source keep their saved citation. Sets the job's `updated_at` to now. Returns `404` with `not_found` if the job or source does not exist or belongs to another user.

There is no update endpoint for sources. To change a source, remove it and add it again.

---

### GET /jobs/:jobId/messages

**Purpose:** List a job's chat messages.
**Auth:** required
**Request body:** none
**Response:** `200 OK`

```json
[
  {
    "id": "0a1b2c3d-4e5f-4061-8273-8495a6b7c8d9",
    "job_id": "7d2f6c1e-4b8a-4f0e-9a3d-2c5e8f1b6a90",
    "role": "user",
    "content": "What are the mandatory requirements for bidders?",
    "output_style": null,
    "engine": null,
    "citations": [],
    "created_at": "2026-12-01T16:02:51Z"
  },
  {
    "id": "1b2c3d4e-5f60-4172-9384-95a6b7c8d9e0",
    "job_id": "7d2f6c1e-4b8a-4f0e-9a3d-2c5e8f1b6a90",
    "role": "assistant",
    "content": "- Bidders must hold ISO 9001 certification at the time of submission [1]\n- A minimum of three public-sector references from the last five years is required [1]\n- All staff on site need an enhanced background check before the start date [1]\n- Our Harbour Trust bid already evidenced all three, so the same documents can be reused [2]",
    "output_style": "bullet_points",
    "engine": "claude",
    "citations": [
      { "source_id": "c9a1e2d4-5b6f-4a7c-8e90-1f2a3b4c5d6e", "title": "Tender specification v2" },
      { "source_id": "e3f4a5b6-7c8d-4e9f-a0b1-2c3d4e5f6a7b", "title": "2025-harbour-trust-winning-bid.md" }
    ],
    "created_at": "2026-12-01T16:03:10Z"
  }
]
```

**Notes:** Ordered by `created_at`, oldest first. Returns `[]` when the job has no messages. For `role: "user"` messages, `output_style` and `engine` are `null` and `citations` is `[]`. Returns `404` with `not_found` if the job does not exist or belongs to another user.

---

### POST /jobs/:jobId/messages

**Purpose:** Ask a question in a job's chat. The backend saves the question, produces an answer from the job's sources in the job's current output style, saves the answer, and returns both.
**Auth:** required
**Request body:**

```json
{ "content": "What are the mandatory requirements for bidders?" }
```

**Response:** `201 Created`

```json
{
  "user_message": {
    "id": "0a1b2c3d-4e5f-4061-8273-8495a6b7c8d9",
    "job_id": "7d2f6c1e-4b8a-4f0e-9a3d-2c5e8f1b6a90",
    "role": "user",
    "content": "What are the mandatory requirements for bidders?",
    "output_style": null,
    "engine": null,
    "citations": [],
    "created_at": "2026-12-01T16:02:51Z"
  },
  "assistant_message": {
    "id": "1b2c3d4e-5f60-4172-9384-95a6b7c8d9e0",
    "job_id": "7d2f6c1e-4b8a-4f0e-9a3d-2c5e8f1b6a90",
    "role": "assistant",
    "content": "- Bidders must hold ISO 9001 certification at the time of submission [1]\n- A minimum of three public-sector references from the last five years is required [1]\n- All staff on site need an enhanced background check before the start date [1]\n- Our Harbour Trust bid already evidenced all three, so the same documents can be reused [2]",
    "output_style": "bullet_points",
    "engine": "claude",
    "citations": [
      { "source_id": "c9a1e2d4-5b6f-4a7c-8e90-1f2a3b4c5d6e", "title": "Tender specification v2" },
      { "source_id": "e3f4a5b6-7c8d-4e9f-a0b1-2c3d4e5f6a7b", "title": "2025-harbour-trust-winning-bid.md" }
    ],
    "created_at": "2026-12-01T16:03:10Z"
  }
}
```

**Notes:**

- `content` is required. A missing or empty `content` returns `400` with `validation_error`.
- If the job has no sources, returns `400` with this body and saves nothing: `{ "error": "no_sources", "message": "Add a source before you start chatting." }`
- The answer's `content` is Markdown. It uses the `output_style` saved on the job at the moment the question is sent.
- `citations` lists each source the answer referred to with a `[n]` marker, once each, in source order.
- `engine` is `"claude"` or `"builtin"` and says which answer engine wrote the answer. See "Answer engine" below.
- This call can take up to two minutes when the Claude engine is active. The frontend must wait for it and show a "Thinking…" state.
- Sets the job's `updated_at` to now.
- Returns `404` with `not_found` if the job does not exist or belongs to another user.

There are no update or delete endpoints for messages. Messages are removed only when their job is deleted.

---

### GET /jobs/:jobId/export

**Purpose:** Build the export file for one answer. The frontend turns the response into a file download.
**Auth:** required
**Query parameters:** `message_id` (optional) — the `id` of an assistant message in this job. When left out, the most recent assistant message is exported.
**Request body:** none
**Response:** `200 OK`

```json
{
  "filename": "riverside-council-cleaning-tender-bullet-points.md",
  "mime_type": "text/markdown",
  "content": "# Riverside Council cleaning tender\n\n**Question:** What are the mandatory requirements for bidders?\n**Output style:** Bullet points\n**Exported:** 2026-12-02T08:50:11Z\n\n---\n\n- Bidders must hold ISO 9001 certification at the time of submission [1]\n- A minimum of three public-sector references from the last five years is required [1]\n- All staff on site need an enhanced background check before the start date [1]\n- Our Harbour Trust bid already evidenced all three, so the same documents can be reused [2]\n\n---\n\n## Sources used\n\n1. Tender specification v2\n2. 2025-harbour-trust-winning-bid.md\n"
}
```

**Notes:**

- `filename` is the job title in lower case with every run of non-alphanumeric characters replaced by one hyphen, then a hyphen, then the output style with underscores as hyphens, then `.md`.
- `content` follows the layout in the example exactly: job title heading, question, output style label, export time, a rule, the answer, a rule, then a numbered "Sources used" list. The question is the nearest user message before the exported answer. When the answer has no citations, the list is replaced by the line `No sources were used.`
- If the job has no assistant messages, returns `404` with this body: `{ "error": "no_output", "message": "This job has no results to export yet." }`
- If `message_id` is given but is not an assistant message in this job, returns `404` with `not_found`.
- Returns `404` with `not_found` if the job does not exist or belongs to another user.

## Answer engine

The backend keeps all answer logic in one file, `server/lib/answerEngine.js`, which exposes one function. It takes the question, the job's sources (oldest first), the output style, and the recent chat history. It returns `{ content, engine, citations }`.

### Choosing the engine

- If `ANTHROPIC_API_KEY` is set in the server environment, use the Claude engine.
- Otherwise use the built-in engine.
- If the Claude call throws an error or stops with `stop_reason: "refusal"`, log the reason on the server and answer with the built-in engine instead. The saved message then has `engine: "builtin"`.

### Claude engine

Uses the official `@anthropic-ai/sdk` package. The model is `process.env.ANTHROPIC_MODEL` or, when that is not set, `claude-opus-5-5`. The call:

```js
const client = new Anthropic({ timeout: 120000, maxRetries: 1 }); // reads ANTHROPIC_API_KEY

const response = await client.beta.messages.create({
  model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
  max_tokens: 16000,
  betas: ["server-side-fallback-2026-07-01"],
  fallbacks: "default",
  output_config: { effort: "medium" },
  system: SYSTEM_PROMPT,
  messages: [...history, { role: "user", content: finalUserTurn }],
});

const text = response.content
  .filter((block) => block.type === "text")
  .map((block) => block.text)
  .join("");
```

Do not send `temperature`, `top_p`, `top_k`, or a `thinking` setting. The model rejects them.

- `SYSTEM_PROMPT` tells the model it is the research assistant inside Jobbook. It must answer only from the numbered sources it is given. It must mark each claim with the number of the source it came from, in square brackets, for example `[1]`. If the sources do not cover the question, it must reply with one sentence starting "The sources in this job do not cover" and use no markers. It must write in Markdown, follow the requested output style exactly, and add no preamble or closing remarks.
- `history` is the last 10 saved messages before the new question, oldest first, mapped to `user` and `assistant` roles with their `content`. If the first one is an assistant message, drop it so the list starts with a user message.
- `finalUserTurn` contains every source in full, each wrapped as `<source index="N" title="...">...</source>` and numbered from 1 in source order, then the output style label with its "shape of the answer" description from the table above, then the question.

### Built-in engine

A small, repeatable engine with no outside calls.

1. Split every source into passages (sentences or short paragraphs).
2. Take the words of the question that are three letters or longer and are not common filler words. Score each passage by how many of those words it contains, ignoring case.
3. Keep up to five passages with a score of at least one, best first.
4. If none score, return the content `The sources in this job do not cover that question.` with no citations.
5. Otherwise lay the kept passages out in the requested output style, ending each passage with its source's `[n]` marker.

### Citations

For both engines, `citations` is built the same way. Find every `[n]` marker in the answer where `n` is a valid source number. For each distinct `n`, add `{ "source_id", "title" }` for that source. Order by `n`.

## Database schema

The backend creates these tables in `server/migrations/001_init.sql`. Route handlers talk to Supabase as the signed-in user (publishable key plus the user's token), so the row-level security rules below are what keep each user's data private.

```sql
create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  output_style text not null default 'summary'
    check (output_style in ('summary', 'bullet_points', 'briefing_doc', 'faq')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists sources (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  kind text not null default 'text' check (kind in ('text', 'file')),
  file_name text,
  content text not null,
  char_count integer not null,
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  output_style text,
  engine text,
  citations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists sources_job_id_idx on sources (job_id, created_at);
create index if not exists messages_job_id_idx on messages (job_id, created_at);

alter table jobs enable row level security;
alter table sources enable row level security;
alter table messages enable row level security;

drop policy if exists jobs_owner on jobs;
create policy jobs_owner on jobs for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists sources_owner on sources;
create policy sources_owner on sources for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists messages_owner on messages;
create policy messages_owner on messages for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on jobs, sources, messages to authenticated;
grant all on jobs, sources, messages to service_role;

notify pgrst, 'reload schema';
```

## Conventions

- All request and response bodies are JSON.
- Timestamps are ISO 8601 strings (e.g. `"2026-01-15T09:30:00Z"`).
- IDs are UUID v4 strings (Supabase default).
- The backend never returns `user_id` in response bodies — it's implicit from the session.
- `POST` returns `201 Created` with the created resource.
- `PUT` returns `200 OK` with the updated resource.
- `DELETE` returns `204 No Content`.
- Error responses use shape: `{ "error": "short_code", "message": "Human readable." }`
- The error codes in use are `unauthorized` (401), `validation_error` (400), `no_sources` (400), `source_limit_reached` (400), `not_found` (404), `no_output` (404), and `server_error` (500).
- A path id that is not a valid UUID is treated as `404 not_found`.
- Text fields are trimmed before they are checked and saved, except a source's `content`, which is saved exactly as sent.

## What agents must NOT do

- Do not add or remove endpoints without updating this file first.
- Do not change response shapes. The frontend and backend engineers build against this document in parallel — shape drift breaks the build.
- Do not skip JWT middleware on protected routes (except on `clickable` level where it's explicitly mocked).
- Do not cut a source short to make it fit. Reject content over the limit with `validation_error`.
- Do not send source text or questions anywhere other than the Anthropic API, and only when `ANTHROPIC_API_KEY` is set.
