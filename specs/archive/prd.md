# Jobbook — PRD

_Built with Sprint Zero. Reference: Gemini Notebook (formerly NotebookLM). Level: MVP._

## 1. Problem statement

People who work from documents (a tender pack, a set of interview notes, a client brief) spend most of their time re-reading to find one answer, then re-writing it into the shape someone else needs. General chat assistants answer from the open internet and cannot be trusted to stick to the documents in hand.

Jobbook gives each piece of work its own "job". The user drops the relevant material into the job, picks the shape of answer they want, and asks questions. Answers come only from the material in that job, point back to the sources they used, and can be exported as a file. The reference product proves the demand. This build shows the same loop works in a small, self-hosted form.

## 2. Goals

- Enable a new user to sign up and create their first job in under 1 minute.
- Enable a user to add a text source to a job in under 30 seconds.
- Enable a user to go from a question to an answer in the output box in under 20 seconds.
- Enable a user to export the current output as a file in one click.
- Keep every job, source, and chat message private to the user who created it, and still there after a reload or a new login.

## 3. Non-goals

The scope file lists no excludes. The items below are things the reference does that are out of scope at MVP level.

- Sources other than plain text: PDFs, Word files, web links, YouTube videos, audio, images, and Google Drive files.
- Finding sources on the web (discover sources, deep research).
- Generated media: audio overviews, video overviews, mind maps, infographics, slide decks, flashcards, quizzes, and data tables.
- Notes, saving answers as notes, and turning notes into sources.
- Sharing a job with other people, public links, and usage analytics.
- Ticking individual sources on and off for a question. Every source in the job is always used.
- Automatic job summaries and suggested questions.
- Custom chat instructions and answer-length settings. One output style picker replaces them.
- Export to Google Docs or Sheets. Export is a file download.
- Sign-in with Google. Sign-in is email and password.
- Plans, billing, and usage limits beyond simple size caps.
- Mobile apps and output language settings.
- Error-state polish, loading skeletons, and form validation beyond the basics. Those belong to the Prod level.

## 4. Users & use cases

Marta is a bid manager at a facilities company. A 40-page tender arrives on Monday. She creates a job called "Riverside Council cleaning tender", pastes in the tender text and her company's last winning bid, picks the "Briefing doc" style, and asks "What are the mandatory requirements and where are we weakest?". She reads the result in the output box, exports it, and sends the file to her director before lunch.

Dev is a product manager who has just finished eight customer interviews. He creates a job called "Checkout research, June", uploads his eight notes files, picks "Bullet points", and asks "What did people say about delivery fees?". Each bullet shows which interview it came from, so he can quote customers accurately in his roadmap review.

Aisha is a recruiter comparing a role description against three candidate summaries. She keeps one job per open role. She switches the style to "FAQ" to prepare the hiring manager for likely questions, exports the result, and comes back the next day to find the job, its sources, and the whole conversation exactly as she left them.

## 5. User stories

### Must-have

- As a new user, I want to sign up with email and password so that I can access the product.
- As a returning user, I want to log in so that I can see my own data.
- As a signed-in user, I want my session to persist across reloads so that I don't have to log in every time.
- As a signed-in user, I want to log out so that my session ends.
- As a signed-in user, I want to see a list of my jobs so that I can find and reopen my work.
- As a signed-in user, I want to create a job with a name so that each piece of work has its own space.
- As a signed-in user, I want to add a source to a job by pasting text so that the assistant has material to answer from.
- As a signed-in user, I want to choose an output style for a job so that answers arrive in the shape I need.
- As a signed-in user, I want to ask a question in a job's chat and get an answer drawn only from that job's sources so that I can trust the answer.
- As a signed-in user, I want the latest answer shown in an output box, with the sources it used, so that I can read the result clearly.
- As a signed-in user, I want to export the result in the output box as a file so that I can use it outside the product.

### Should-have

- As a signed-in user, I want to add a source by uploading a text or Markdown file so that I don't have to copy and paste.
- As a signed-in user, I want to remove a source from a job so that outdated material stops influencing answers.
- As a signed-in user, I want to rename a job so that its name stays accurate as the work changes.
- As a signed-in user, I want to delete a job so that finished work doesn't clutter my list.
- As a signed-in user, I want to click an earlier answer in the chat to show it in the output box so that I can export an older result.
- As a signed-in user, I want to copy the output to my clipboard so that I can paste it into an email quickly.

### Nice-to-have

- As a user, I want to add a web page or PDF as a source so that I can use material I haven't copied out.
- As a user, I want to tick sources on and off so that I can focus a question on part of my material.
- As a user, I want suggested questions when I open a job so that I know where to start.
- As a user, I want to click a citation and jump to the exact passage so that I can check a claim quickly.
- As a user, I want to share a job with a colleague so that we can work from the same material.
- As a user, I want an audio overview of my sources so that I can listen instead of read.
- As a user, I want to export to Google Docs so that the result lands where my team already works.

## 6. Acceptance criteria

**Sign up**

- Given a visitor on the signup page, when they submit a new email and a password, then an account is created, they are signed in, and they land on the jobs list.
- Given a visitor who submits an email that is already registered, when the signup fails, then an error message appears on the page and they stay on the signup page.

**Log in**

- Given a registered user on the login page, when they submit the correct email and password, then they land on the jobs list and see only their own jobs.
- Given a registered user who submits a wrong password, when the login fails, then an error message appears on the page and they stay on the login page.

**Session persists**

- Given a signed-in user on any product screen, when they reload the browser, then they stay signed in on the same screen.
- Given a visitor who is not signed in, when they open a product screen address directly, then they are sent to the login page.

**Log out**

- Given a signed-in user, when they click "Log out", then their session ends and they land on the public landing page.
- Given a user who has logged out, when they open a product screen address directly, then they are sent to the login page.

**See my jobs**

- Given a signed-in user with saved jobs, when they open the jobs list, then each job shows its name, its number of sources, and when it was last updated, newest first.
- Given a signed-in user with no jobs, when they open the jobs list, then they see a short message inviting them to create their first job.
- Given two different users, when each opens the jobs list, then neither sees the other's jobs.

**Create a job**

- Given a signed-in user on the jobs list, when they click "New job", type a name, and click "Save", then the job is saved and its workspace opens.
- Given a job that was just created, when the user returns to the jobs list or reloads, then the job is still there.

**Add a source by pasting text**

- Given a user in a job workspace, when they click "Add source", enter a title and paste text, and click "Save", then the source appears in the job's sources list with its title and size.
- Given a job with saved sources, when the user reloads the workspace, then the same sources are listed.

**Choose an output style**

- Given a user in a job workspace, when they pick one of the four styles (Summary, Bullet points, Briefing doc, FAQ), then the choice is saved to the job.
- Given a job with a saved style, when the user reloads the workspace, then the same style is selected.
- Given a new job, when it is first opened, then the style is "Summary".

**Chat with sources**

- Given a job with at least one source, when the user types a question and sends it, then the question appears in the chat, followed by an answer written in the job's current output style.
- Given an answer, when it draws on a source, then it names that source in its list of sources used.
- Given a question the sources do not cover, when the user sends it, then the answer says the sources do not cover it instead of making something up.
- Given a job with no sources, when the user opens the chat, then sending is blocked and a message asks them to add a source first.
- Given a job with past questions and answers, when the user reloads or logs in again later, then the whole conversation is still shown in order.

**See the result in the output box**

- Given a user who has just received an answer, when the answer arrives, then the output box shows that answer in full, labelled with the output style used and the sources it drew on.
- Given a job with past answers, when the user opens the workspace, then the output box shows the most recent answer.
- Given a job with no answers yet, when the user opens the workspace, then the output box shows a short message saying results will appear there.

**Export**

- Given a result in the output box, when the user clicks "Export", then a Markdown file downloads containing the job name, the question, the output style, the answer, and the sources used.
- Given a job with no answers yet, when the user looks at the output box, then the "Export" button is disabled.

## 7. Risks & assumptions

**Risks**

- Answer quality depends on an AI model. The fixed Sprint Zero stack has none, so the build adds an optional Claude API connection. Without an `ANTHROPIC_API_KEY`, answers come from a simple built-in engine that quotes matching passages. That proves the loop but reads far less naturally.
- AI answers take several seconds and cost money per question. A large job (many long sources) costs more per question because every source is sent with every question.
- Supabase's free tier pauses projects after a week without activity and caps database size at 500 MB. Long pasted sources are stored as plain text and will use that space.
- Supabase email signups may require email confirmation, depending on project settings. If confirmation is on, new signups cannot reach the product until they click the emailed link. The seeded demo user is not affected.
- An AI model can still misread a source. Showing the sources used reduces the risk but does not remove it.

**Assumptions**

- `[ASSUMPTION]` "Job" replaces "notebook" as the name of the container everywhere in the product.
- `[ASSUMPTION]` "Output style" is a single choice per job from four fixed styles: Summary, Bullet points, Briefing doc, FAQ.
- `[ASSUMPTION]` "Output box" is a panel beside the chat that shows the latest answer in full. The chat keeps the running conversation.
- `[ASSUMPTION]` "Export" means downloading the result in the output box as a Markdown (.md) file, which opens in any text editor.
- `[ASSUMPTION]` Sources are plain text only at this level, pasted or read from .txt and .md files.
- `[ASSUMPTION]` Each source is capped at 50,000 characters and each job at 10 sources, to keep AI cost and response time predictable.
- `[ASSUMPTION]` Email confirmation is switched off in the Supabase project, so a new signup is signed in straight away.

## 8. Open questions

- Should real AI answers be on for the demo? This needs an Anthropic API key added to `.env`. The product works without it, using the built-in engine.
- Should export also offer Word or PDF, or is Markdown enough for the audience?
- Are four output styles the right four?

None of these blocks building.

## 9. Success metrics

**Leading indicators**

- Share of new signups who create a job and add a source in their first session.
- Share of jobs with at least one question asked.
- Median time from signup to first exported result.

**Lagging indicators**

- Share of users who come back to an existing job within seven days.
- Exports per active user per week.
