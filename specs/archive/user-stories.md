# User stories

_Level: MVP. Expanded from `docs/prd.md`._

Screens referred to below:

- `/` — public landing page
- `/login` and `/signup` — account pages
- `/app/jobs` — the jobs list. This is where users land after logging in or signing up.
- `/app/jobs/:id` — the job workspace, with three panels: Sources (left), Chat (middle), Output (right)

## Must-have

### Story 1 — Sign up with email and password

**Story:** As a new user, I want to sign up with email and password so that I can access the product.

**Acceptance criteria:**

- Given a visitor on `/signup`, when they fill `email-input` and `password-input` with a new email and a password of at least 6 characters and click the "Sign up" button (`signup-button`), then a Supabase session is created and they land on `/app/jobs`.
- Given a visitor on `/signup`, when they submit an email that is already registered, then the Supabase error message is shown on the page and the address stays `/signup`.
- Given a visitor on `/signup`, when they click `go-to-login`, then they land on `/login`.

**Priority:** Must-have
**Effort:** Small

### Story 2 — Log in with email and password

**Story:** As a returning user, I want to log in so that I can see my own data.

**Acceptance criteria:**

- Given a visitor on `/`, when they click `nav-login`, then they land on `/login`.
- Given a registered user on `/login`, when they fill `email-input` and `password-input` correctly and click the "Log in" button (`login-button`), then a Supabase session is created and they land on `/app/jobs`.
- Given a registered user on `/login`, when they submit a wrong password, then the Supabase error message is shown on the page and the address stays `/login`.
- Given a signed-in user on `/app/jobs`, when the list loads, then it contains only jobs that user created.

**Priority:** Must-have
**Effort:** Small

### Story 3 — Session persists across reload

**Story:** As a signed-in user, I want my session to persist across reloads so that I don't have to log in every time.

**Acceptance criteria:**

- Given a signed-in user on `/app/jobs` or `/app/jobs/:id`, when they reload the browser, then the same screen is shown and the "Log out" button (`logout-button`) is still visible.
- Given a visitor with no session, when they open `/app/jobs` directly, then they are redirected to `/login`.
- Given a request to any `/api/*` endpoint with a missing, invalid, or expired token, when the backend receives it, then it responds `401` with `{ "error": "unauthorized", "message": "Invalid or expired token." }`.

**Priority:** Must-have
**Effort:** Small

### Story 4 — Log out

**Story:** As a signed-in user, I want to log out so that my session ends.

**Acceptance criteria:**

- Given a signed-in user on any `/app/*` screen, when they click the "Log out" button (`logout-button`), then the Supabase session is cleared and they land on `/`.
- Given a user who has just logged out, when they open `/app/jobs` directly, then they are redirected to `/login`.

**Priority:** Must-have
**Effort:** Small

### Story 5 — See my jobs

**Story:** As a signed-in user, I want to see a list of my jobs so that I can find and reopen my work.

**Acceptance criteria:**

- Given a signed-in user with saved jobs, when `/app/jobs` loads, then each job appears as a card (`job-card`) showing its title, its number of sources (for example "3 sources"), and its last-updated date, ordered newest first.
- Given a signed-in user with no jobs, when `/app/jobs` loads, then a message (`jobs-empty`) reads "No jobs yet. Create your first job to get started."
- Given a job card, when the user clicks it, then they land on `/app/jobs/:id` for that job.
- Given two different users, when each loads `/app/jobs`, then neither list contains the other's jobs.

**Priority:** Must-have
**Effort:** Small

### Story 6 — Create a job

**Story:** As a signed-in user, I want to create a job with a name so that each piece of work has its own space.

**Acceptance criteria:**

- Given a signed-in user on `/app/jobs`, when they click the "New job" button (`new-job-button`), then a form appears with a text input named `title`.
- Given the new job form, when the user types a title and clicks the "Save" button (`save-job`), then the job is saved to the database and they land on `/app/jobs/:id` with the title shown as the page heading (`job-title`).
- Given a job that was just created, when the user goes back to `/app/jobs` or reloads, then the job is in the list with "0 sources".

**Priority:** Must-have
**Effort:** Small

### Story 7 — Add a source by pasting text

**Story:** As a signed-in user, I want to add a source to a job by pasting text so that the assistant has material to answer from.

**Acceptance criteria:**

- Given a user on `/app/jobs/:id`, when they click the "Add source" button (`add-source-button`), then a form appears with a text input named `title` and a text area named `content`.
- Given the add source form, when the user fills both fields and clicks the "Save" button (`save-source`), then the source is saved to the database and appears in the Sources panel as an item (`source-item`) showing its title and its size in characters.
- Given a job with saved sources, when the user reloads `/app/jobs/:id`, then the same sources are listed.
- Given a job that already has 10 sources, when the user tries to save another, then the message "This job already has the maximum of 10 sources." is shown and nothing is saved.

**Priority:** Must-have
**Effort:** Medium

### Story 8 — Choose an output style

**Story:** As a signed-in user, I want to choose an output style for a job so that answers arrive in the shape I need.

**Acceptance criteria:**

- Given a user on `/app/jobs/:id`, when the workspace loads, then four style buttons are visible: "Summary" (`style-summary`), "Bullet points" (`style-bullet_points`), "Briefing doc" (`style-briefing_doc`), and "FAQ" (`style-faq`). Exactly one has `aria-pressed="true"`.
- Given a new job, when its workspace first loads, then "Summary" is the selected style.
- Given the style buttons, when the user clicks a different style, then that button becomes the selected one and the choice is saved to the job.
- Given a job with a saved style, when the user reloads `/app/jobs/:id`, then the same style is selected.

**Priority:** Must-have
**Effort:** Small

### Story 9 — Chat with sources

**Story:** As a signed-in user, I want to ask a question in a job's chat and get an answer drawn only from that job's sources so that I can trust the answer.

**Acceptance criteria:**

- Given a job with at least one source, when the user types a question in the chat box (`chat-input`, named `content`) and clicks the "Send" button (`send-button`), then the question appears in the chat as a user message (`chat-message-user`).
- Given a sent question, when the answer comes back, then it appears below the question as an assistant message (`chat-message-assistant`), written in the job's currently selected output style.
- Given a question is waiting for its answer, when the request is in flight, then the "Send" button is disabled and the text "Thinking…" is visible in the chat.
- Given a question the sources do not cover, when the answer comes back, then it says the sources do not cover the question and lists no sources used.
- Given a job with no sources, when the workspace loads, then the "Send" button is disabled and a message (`chat-needs-source`) reads "Add a source before you start chatting."
- Given a job with past messages, when the user reloads `/app/jobs/:id` or logs in again later, then every message is shown in the order it was sent.

**Priority:** Must-have
**Effort:** Large

### Story 10 — See the result in the output box

**Story:** As a signed-in user, I want the latest answer shown in an output box, with the sources it used, so that I can read the result clearly.

**Acceptance criteria:**

- Given a user who has just received an answer, when it arrives, then the output box (`output-box`) shows the full answer text, a label with the output style used (`output-style-label`, for example "Bullet points"), and a list of the titles of the sources used (`output-sources`).
- Given a job with past answers, when the workspace loads, then the output box shows the most recent answer.
- Given a job with no answers yet, when the workspace loads, then the output box shows a message (`output-empty`) reading "Results will appear here after you ask a question."
- Given an answer formatted with headings and bullet lists, when it is shown in the output box, then headings and bullets are displayed as headings and bullets, not as raw symbols.

**Priority:** Must-have
**Effort:** Medium

### Story 11 — Export the result

**Story:** As a signed-in user, I want to export the result in the output box as a file so that I can use it outside the product.

**Acceptance criteria:**

- Given a result in the output box, when the user clicks the "Export" button (`export-button`), then the browser downloads a file whose name ends in `.md`.
- Given the downloaded file, when it is opened, then it contains the job title, the question that was asked, the output style, the full answer, and the titles of the sources used.
- Given a job with no answers yet, when the workspace loads, then the "Export" button is disabled.

**Priority:** Must-have
**Effort:** Small

## Should-have

### Story 12 — Add a source by uploading a file

**Story:** As a signed-in user, I want to add a source by uploading a text or Markdown file so that I don't have to copy and paste.

**Acceptance criteria:**

- Given the add source form, when the user chooses a `.txt` or `.md` file with the file picker (`source-file-input`), then the `title` field is filled with the file name and the `content` field is filled with the file's text.
- Given a form filled from a file, when the user clicks "Save" (`save-source`), then the source is saved and appears in the Sources panel like a pasted source.
- Given the file picker, when it opens, then it only offers `.txt` and `.md` files.

**Priority:** Should-have
**Effort:** Small

### Story 13 — Remove a source

**Story:** As a signed-in user, I want to remove a source from a job so that outdated material stops influencing answers.

**Acceptance criteria:**

- Given a source in the Sources panel, when the user clicks its "Remove" button (`remove-source-button`), then the source disappears from the panel and is deleted from the database.
- Given a removed source, when the user asks a new question, then the answer does not draw on it.

**Priority:** Should-have
**Effort:** Small

### Story 14 — Rename a job

**Story:** As a signed-in user, I want to rename a job so that its name stays accurate as the work changes.

**Acceptance criteria:**

- Given a user on `/app/jobs/:id`, when they click the "Rename" button (`rename-job-button`), then the heading becomes a text input named `title` holding the current title.
- Given the rename input, when the user changes the text and clicks "Save" (`save-job-title`), then the new title is saved and shown as the heading, and it also shows on `/app/jobs`.

**Priority:** Should-have
**Effort:** Small

### Story 15 — Delete a job

**Story:** As a signed-in user, I want to delete a job so that finished work doesn't clutter my list.

**Acceptance criteria:**

- Given a user on `/app/jobs/:id`, when they click the "Delete job" button (`delete-job-button`) and then the "Yes, delete" button (`confirm-delete-job`) that appears on the page, then the job, its sources, and its messages are deleted and they land on `/app/jobs`.
- Given a deleted job, when the user loads `/app/jobs`, then it is no longer in the list.

**Priority:** Should-have
**Effort:** Small

### Story 16 — Show an earlier answer in the output box

**Story:** As a signed-in user, I want to click an earlier answer in the chat to show it in the output box so that I can export an older result.

**Acceptance criteria:**

- Given a chat with more than one answer, when the user clicks an earlier assistant message (`chat-message-assistant`), then the output box shows that answer with its own style label and sources.
- Given an earlier answer is shown in the output box, when the user clicks "Export", then the downloaded file contains that answer and the question that led to it.

**Priority:** Should-have
**Effort:** Small

### Story 17 — Copy the output

**Story:** As a signed-in user, I want to copy the output to my clipboard so that I can paste it into an email quickly.

**Acceptance criteria:**

- Given a result in the output box, when the user clicks the "Copy" button (`copy-button`), then the answer text is placed on the clipboard and the button text changes to "Copied" for two seconds.
- Given a job with no answers yet, when the workspace loads, then the "Copy" button is disabled.

**Priority:** Should-have
**Effort:** Small

## Nice-to-have

- Add a web page or PDF as a source.
- Tick sources on and off to focus a question on part of the material.
- See suggested questions when a job opens.
- Click a citation to jump to the exact passage in the source.
- Share a job with a colleague.
- Listen to an audio overview of the sources.
- Export a result to Google Docs.

## Edge cases to discuss

- A user pastes a source longer than 50,000 characters. The build rejects it with a clear message instead of silently cutting it short. Is that the right call, or should long text be split into several sources?
- The AI service is slow or fails mid-question. The build falls back to the built-in engine so the user still gets an answer. Should the user be told which engine answered?
- A user changes the output style after several answers. Earlier answers keep the style they were written in. Only new answers use the new style.
- A user removes a source that earlier answers drew on. Those answers stay in the chat and still show the removed source's title.
- A user sends a second question while the first is still being answered. The build prevents this by disabling "Send" until the answer arrives.

## Questions for the team

1. Should real AI answers be switched on for the demo by adding an Anthropic API key? The build works either way.
2. Is Markdown the right export format for the audience, or do they expect Word or PDF?
