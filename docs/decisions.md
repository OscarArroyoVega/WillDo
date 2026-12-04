# Decisions

_Sprint Zero build compared to Gemini Notebook (formerly NotebookLM). Level: MVP._

## Why this document exists

We built Jobbook, a small version of Google's Gemini Notebook. A user creates a job, adds text sources, picks an output style, asks questions, reads the result in an output box, and exports it. The reference is a large product with dozens of features built over three years. This build is an MVP, which means one core loop working end-to-end with real accounts and real saved data. Every cut below was made for one of two reasons: the feature is not part of that core loop, or it needs heavy tooling that an MVP does not justify.

## Scope decisions

### Notebooks are called jobs

- **Reference does:** Calls the container for sources and chat a "notebook".
- **We chose to:** Call it a "job" everywhere: on screen, in the data, and in the API.
- **Reason:** The scope file asks for this rename directly.

### Sign-in uses email and password

- **Reference does:** Signs users in with their Google account.
- **We chose to:** Use email and password accounts.
- **Reason:** MVP level uses the built-in login of the fixed stack. Google sign-in needs extra setup in Google's console that adds nothing to the core loop.

### Sources are plain text only

- **Reference does:** Accepts PDFs, Word files, audio, images, spreadsheets, web links, YouTube links, and Google Drive files.
- **We chose to:** Accept pasted text, plus .txt and .md file uploads.
- **Reason:** The core loop needs "add sources" to work, and text proves it. Every other format needs its own conversion tooling, which is outside MVP level.

### No web source discovery or deep research

- **Reference does:** Searches the web for sources on a topic and can run a longer research task.
- **We chose to:** Leave it out. Users bring their own material.
- **Reason:** Core loop only. The loop starts with sources the user already has.

### Every source is always used

- **Reference does:** Lets users tick sources on and off to control what the assistant reads.
- **We chose to:** Use every source in the job for every question.
- **Reason:** Core loop only. The loop works without per-question source selection, and a user can remove a source they no longer want.

### Sources cannot be edited or renamed

- **Reference does:** Lets users rename sources and view each one with an automatic summary and key topics.
- **We chose to:** Show a title, size, and short preview. To change a source, remove it and add it again.
- **Reason:** MVP level. Viewing and editing sources is polish around the loop, not part of it.

### No automatic job summary or suggested questions

- **Reference does:** Writes an overview of the sources and suggests starter questions when a notebook opens.
- **We chose to:** Open the workspace with an empty chat and a prompt to ask a question.
- **Reason:** Core loop only. These help a user get started but the loop works without them.

### One output style picker replaces chat settings and Studio formats

- **Reference does:** Splits "how the answer is shaped" across chat settings (style, length, custom instructions) and separate Studio report formats (briefing doc, study guide, FAQ, timeline, blog post).
- **We chose to:** Offer one picker per job with four fixed styles: Summary, Bullet points, Briefing doc, FAQ. The style applies to every chat answer.
- **Reason:** The scope file's core loop says "choose an output style" as one step. One control keeps that step simple.

### Sources used are listed, not linked to exact passages

- **Reference does:** Shows numbered citations in each answer that jump to the exact quoted passage inside the source.
- **We chose to:** Keep the numbered markers in the answer and list the sources they refer to underneath. Clicking does not jump to a passage.
- **Reason:** MVP level. Knowing which source an answer came from keeps the trust; passage-level linking needs a source viewer that is outside the core loop.

### One output box replaces the Studio panel

- **Reference does:** Has a Studio panel holding many saved items: notes, reports, audio, video, mind maps.
- **We chose to:** Show a single output box with the latest answer in full, the style used, and the sources used.
- **Reason:** The scope file's core loop names "see the results in the output box". One box showing one result is the simplest thing that satisfies it.

### No notes

- **Reference does:** Lets users save answers as notes, write their own notes, and turn notes into sources.
- **We chose to:** Leave notes out. The chat history is saved, and any answer can be exported.
- **Reason:** Core loop only. Export covers the "keep this result" need.

### No generated media

- **Reference does:** Produces audio overviews, video overviews, mind maps, infographics, slide decks, flashcards, quizzes, and data tables.
- **We chose to:** Produce written answers only.
- **Reason:** MVP level. Each of these is a product in its own right and none is in the core loop.

### Export is a Markdown file download

- **Reference does:** Copies notes, exports to Google Docs and Sheets, and downloads audio and video.
- **We chose to:** Download the result in the output box as a Markdown (.md) file.
- **Reason:** The core loop ends with "export". A file download needs no outside accounts and opens in any text editor.

### No sharing or analytics

- **Reference does:** Shares notebooks with named people or by public link, and shows usage statistics.
- **We chose to:** Keep every job private to its owner.
- **Reason:** Core loop only. The loop is a single-user flow.

### No featured jobs, emoji, or covers

- **Reference does:** Shows ready-made public notebooks on the home page and gives each notebook an emoji and colour.
- **We chose to:** Show a plain list of the user's own jobs.
- **Reason:** MVP level. Decoration does not change whether the loop works.

### Simple size caps instead of plans

- **Reference does:** Ties limits on notebooks, sources, and daily questions to paid Google AI plans.
- **We chose to:** Apply two fixed caps: 10 sources per job and 50,000 characters per source. No plans or billing.
- **Reason:** MVP level. The caps exist only to keep answer cost and speed predictable.

### No mobile apps, language settings, or Gemini app link

- **Reference does:** Ships Android and iOS apps, lets users choose an output language, and connects notebooks to the Gemini app.
- **We chose to:** Ship one web app in English.
- **Reason:** MVP level. None of these is in the core loop.

## Technical decisions

### Stack: React + Vite + Express + Supabase

- **We chose:** React (Vite) on the frontend, Express on the backend, Supabase for Postgres and auth
- **Reason:** Sprint Zero v1 ships one stack. Users bring their own Supabase project. Five minutes of setup, no server-side maintenance.

### Testing: Playwright via MCP

- **We chose:** Playwright driven by the QA sub-agent through the Playwright MCP
- **Reason:** Browser-driven tests catch the real user journey, including the auth dance. MCP means the agent drives the browser without us wiring a test framework by hand.

### Build level: MVP

- **We chose:** MVP
- **Reason:** The goal is to show the create, add, style, chat, read, export loop actually works with real accounts and saved data. A clickable demo could not prove that, and Prod-level polish is not needed to prove it.

### Answer engine: Claude when a key is present, a built-in engine when not

- **We chose:** The backend answers questions with Anthropic's Claude (model `claude-opus-5-5`, through the official `@anthropic-ai/sdk` package) when `ANTHROPIC_API_KEY` is set in `server/.env`. When the key is missing, or the AI call fails, it uses a small built-in engine that finds the passages matching the question and lays them out in the chosen style. Every answer records which engine wrote it.
- **Reason:** The core loop says "chat with them", and the fixed stack has no AI model. An optional key keeps the kit's four-value setup working out of the box and keeps QA repeatable, while one extra line in `.env` turns on real AI answers for the demo.

### All sources are sent with every question

- **We chose:** Send the full text of every source in the job to the answer engine with each question, plus the last ten chat messages for context.
- **Reason:** The size caps keep a full job well within what the model can read at once. This avoids building a search index, which is the heaviest part of the reference and outside MVP level.

### Files are read in the browser

- **We chose:** When a user uploads a .txt or .md file, the browser reads it and sends the text to the same endpoint as pasted text.
- **Reason:** No file storage or upload handling is needed on the server. One endpoint serves both ways of adding a source.

### Export content is built on the server

- **We chose:** The backend builds the Markdown export and returns it as JSON (file name and content). The browser turns that into a download.
- **Reason:** Rule 7 says every endpoint returns consistent JSON. It also lets QA check the export through the API.

### Deleting a job deletes everything in it

- **We chose:** Removing a job also removes its sources and chat messages.
- **Reason:** Nothing else in the product can reach sources or messages without their job, so keeping them would only leave orphaned data.

## Decisions made during the frontend build

### Logging out goes through its own address

- **We chose:** The "Log out" button goes to `/logout`, which ends the session and then lands on the public landing page.
- **Reason:** The address only becomes `/` once the session is really gone, so no protected screen flashes the login page on the way out.

### The chat box is a single line

- **We chose:** The chat box is a one-line input. The add-source form keeps the large text area.
- **Reason:** Both fields carry the name `content`. Making them different kinds of field keeps them easy to tell apart for the browser tests.

### One form open at a time in the workspace

- **We chose:** Opening the rename form closes the add-source form, and the other way round.
- **Reason:** Both forms have a `title` field. Showing one at a time avoids confusion for users and for the browser tests.

### Answers show full formatting only in the output box

- **We chose:** In the chat, an answer's headings appear as bold lines. Real headings and lists appear in the output box.
- **Reason:** The output box is where results are read, per the core loop. The chat stays compact.

### Copy places the Markdown text on the clipboard

- **We chose:** The "Copy" button copies the answer as Markdown text, the same text the export file holds.
- **Reason:** It pastes cleanly into email and documents, and it matches the export.

### No pricing section on the landing page

- **We chose:** The "Pricing" link on the landing page points to the final sign-up section, which says the product is free.
- **Reason:** The PRD has no plans or billing, so there is nothing to price.

### Signup explains itself when email confirmation is on

- **We chose:** If the Supabase project requires email confirmation, signup shows "Account created. Check your email to confirm it, then log in."
- **Reason:** Without that message a new user would see nothing happen. MVP level assumes confirmation is off, but the screen should not fail silently.

### An expired session shows a message instead of logging the user out

- **We chose:** When the server rejects a request as unauthorised, the message appears on the page. The user is not logged out automatically.
- **Reason:** MVP level. Automatic recovery from expired sessions belongs to Prod polish.

### Styling uses Tailwind

- **We chose:** Tailwind CSS (version 4, through its Vite plugin) for all styling. No component library.
- **Reason:** The frontend engineer's standing instructions allow it for the landing page, and one styling approach across the app keeps files small.

## Decisions made during the backend build

### The database address must be the Session pooler one

- **We chose:** The server connects to the database through Supabase's "Session pooler" address. The migration script now says so when it cannot connect.
- **Reason:** Supabase's "Direct connection" address only works on networks with IPv6 (the newer internet addressing). The build machine has none, so the seed script failed until the address was switched.

### Re-running the seed only resets the two sample jobs

- **We chose:** The seed script deletes and re-creates the two sample jobs by title. Other jobs the demo user created are left alone.
- **Reason:** Seed data must be safe to re-run without wiping work done during a demo.

### The seeded answer comes from the built-in engine

- **We chose:** The sample question and answer in the seed data is always written by the built-in engine.
- **Reason:** Seeding stays repeatable and never spends money on an AI call.

### Export keeps the citation numbers

- **We chose:** The "Sources used" list in an export uses the same numbers as the markers in the answer. An answer that only cites `[2]` lists that source as number 2.
- **Reason:** The numbers in the answer must point to the right line in the list, or the export misleads the reader.

### Built-in answers do not pad

- **We chose:** When fewer than three passages match a question, the built-in engine returns fewer bullets or FAQ entries than the style normally has. Its bullets are short paragraphs, not single lines.
- **Reason:** Inventing filler would break the rule that answers come only from the sources.

### Oversized or broken requests get the standard validation error

- **We chose:** A request body over 1 MB, or one that is not valid JSON, returns the same `validation_error` as any other bad input. Source content that is only blank space is rejected as empty.
- **Reason:** The contract has no separate error code for these, and one consistent error is easier for the frontend to show.

### An empty AI reply counts as a failure

- **We chose:** If Claude returns no text, the built-in engine answers instead.
- **Reason:** The user should never see a blank answer.

### The allowed browser address can be changed

- **We chose:** The server accepts browser requests from the frontend's address by default (now `http://localhost:5174`, see "Ports moved" below). Setting `CLIENT_ORIGIN` in the server's environment changes that address.
- **Reason:** During this run another project was already using port 5173 on the build machine. The setting let QA run on a spare port without stopping the other project.

## Decisions made during QA

- **QA and the first launch ran the frontend on port 5174, not 5173.** Another project on this machine was already using 5173 and was left running. No file was changed for this: the frontend was started with a port flag, and the backend was started with `CLIENT_ORIGIN=http://localhost:5174`. After delivery, 5174 became the default (see "Ports moved" below).
- **Export keeps the answer's own source numbers, left as is.** If an answer cites only source 2, the exported "Sources used" list shows "2. Title" rather than restarting at 1. The numbers match the `[n]` markers in the answer text, so we kept it. The contract only asks for a numbered list.
- **Short answers from the built-in engine are accepted.** For a narrow question it can return fewer than three bullets or FAQ pairs. It does not pad with weak matches.
- **File upload was not driven in the browser.** The QA tool cannot pick a file. The API side of file sources is covered by the integration tests.

## Decisions made after delivery

### Ports moved so Jobbook can run beside another project

- **We chose:** The backend now listens on port 3101 and the frontend on port 5174. The kit's usual ports are 3001 and 5173. The contract, the code, the tests, and the server README all carry the new numbers.
- **Reason:** The product owner runs a second Sprint Zero project ("Circles") on the same machine, and it must keep running. It holds 3001 and 5173. Port 3002 was also taken by another tool, so the backend moved to 3101.
- **Consequence:** QA ran before this change, on backend port 3001. The integration tests were re-run on the new port afterwards.

## What we'd add next

1. **PDF and web link sources.** Most real material arrives as a PDF or a link. This removes the biggest gap between the demo and daily use.
2. **Citations that jump to the passage.** A source viewer with highlighted passages makes answers checkable in one click, which is the reference's main trust feature.
3. **Source selection checkboxes.** Cheap to build once sources exist, and it lets a user focus a question on part of a large job.
4. **Suggested questions and a job summary.** These solve the blank-page problem for a first-time user at low cost, since the answer engine is already in place.
5. **Sharing a job by link.** Turns a personal tool into a team tool, but needs permission rules, so it comes last.
