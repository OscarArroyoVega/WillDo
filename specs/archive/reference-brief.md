# Reference brief — Gemini Notebook (formerly NotebookLM)

**Company URL:** https://notebook.google.com/
**Repo URL:** not provided
**Language(s):** n/a

---

## What it does

Gemini Notebook is Google's AI research assistant. Until mid-2026 it was called NotebookLM, and the old address now redirects to the new one. A user collects their own material (documents, web pages, videos, audio) into a "notebook", then asks questions about it. The assistant answers only from that material and shows numbered citations so the user can check each claim. It can also turn the material into finished outputs such as reports, study guides, audio discussions, and slide decks. It solves the problem of having too much reading and no quick way to question it or reshape it.

## Core user flow

1. The user signs in with a Google account and clicks "Create new notebook".
2. A pop-up asks them to add sources. They upload files, paste text, or paste a web or YouTube link.
3. The notebook opens with three panels: Sources on the left, Chat in the middle, Studio on the right. The assistant shows a short summary of the sources and some suggested questions.
4. The user asks a question in Chat. The answer comes back grounded in the sources, with numbered citations that jump to the quoted passage.
5. The user shapes the output. They can set a conversational style and answer length for chat, or pick a format in Studio (briefing doc, study guide, FAQ, audio overview, and so on).
6. The user keeps the result. They save a chat answer as a note, then copy it, download it, or export it to Google Docs or Sheets.

## How it works (high level)

- Each notebook is a private container. Sources are converted to text and indexed when they are added, so the assistant can search them at question time.
- Answers are "source-grounded". The model is given the relevant passages from the selected sources and told to answer only from them, citing each passage it used.
- The Studio panel runs longer generation jobs (reports, audio, video, slides) in the background and stores each result as an item in the notebook.
- Limits (notebooks, sources per notebook, daily questions) are tied to the user's Google AI plan.

## Feature inventory

| Feature | What it does |
|---------|--------------|
| Google account sign-in | Users sign in with their Google account. No separate signup. |
| Notebook list (home) | Grid or list of the user's notebooks, with title, date, and source count. |
| Create notebook | Starts a new empty notebook and prompts for sources. |
| Rename notebook | Click the title to edit it. A title is suggested automatically from the sources. |
| Delete notebook | Removes a notebook and everything in it. |
| Notebook emoji and cover | An automatically chosen emoji and colour for each notebook. |
| Featured notebooks | Ready-made public notebooks on the home page to explore. |
| Add source: file upload | Upload PDF, text, Markdown, Word, audio, image, and CSV files. |
| Add source: pasted text | Paste raw text as a source. |
| Add source: website link | Paste a URL and the page text is imported. |
| Add source: YouTube link | Imports the video transcript. |
| Add source: Google Drive | Pick Google Docs, Slides, and Sheets from Drive. |
| Discover sources | Describe a topic and the product searches the web for sources to add. |
| Deep research | Runs a longer web research task and adds the report and its sources. |
| Source limits | A cap on sources per notebook (50 on the free tier) and words per source. |
| Source selection checkboxes | Tick or untick sources to control which ones the assistant uses. |
| Source viewer | Open a source to read its full text and an automatic summary with key topics. |
| Rename and delete source | Manage individual sources. |
| Notebook summary | An automatic overview of all sources when the notebook opens. |
| Suggested questions | Starter questions generated from the sources. |
| Chat with sources | Ask questions and get answers grounded only in the selected sources. |
| Inline citations | Numbered markers in each answer that link to the exact passage in a source. |
| Chat history | The conversation is saved in the notebook and reloads on return. |
| Configure chat: style | Choose a conversational style: default, analyst, guide, or a custom instruction. |
| Configure chat: length | Choose shorter, default, or longer answers. |
| Save answer to note | Keep a chat answer as a note in the Studio panel. |
| Notes | Write your own notes alongside saved answers. |
| Convert note to source | Turn a note into a source so later answers can use it. |
| Reports | Generate a briefing doc, study guide, FAQ, timeline, blog post, or custom report. |
| Audio overview | A podcast-style discussion of the sources between two AI hosts. |
| Interactive audio | Join the audio discussion and ask the hosts questions by voice. |
| Video overview | A narrated slide-style video of the sources. |
| Mind map | A clickable branching diagram of the topics in the sources. |
| Flashcards and quizzes | Study aids generated from the sources. |
| Infographics and slide decks | Visual outputs generated from the sources. |
| Data tables | Structured tables pulled from the sources, exportable to Google Sheets. |
| Export and download | Copy notes, export to Google Docs or Sheets, download audio and video. |
| Share notebook | Share with specific people as viewer or editor, or by public link. |
| Notebook analytics | Usage statistics for shared notebooks on paid plans. |
| Output language | Choose the language for answers and generated outputs. |
| Mobile apps | Android and iOS apps with offline audio playback. |
| Plans and usage limits | Free "Standard" tier plus higher limits bundled with Google AI Plus, Pro, and Ultra. |
| Gemini app integration | Notebooks can be attached as context inside the Gemini app. |

## Data model (if repo provided)

Not applicable. No repo was provided.

## Key files and folders (if repo provided)

Not applicable. No repo was provided.

## Who it's for

The person setting it up is an individual with a Google account who has a pile of material to make sense of: a student, researcher, analyst, or writer. The end user is usually that same person, plus anyone they share a notebook with.

## Things worth flagging

- The whole product depends on an AI model (Google's Gemini). Chat answers, summaries, and every Studio output are generated by it. A simplified build needs its own answer engine, and the Sprint Zero stack does not include one by default.
- "Source-grounded with citations" is the feature that makes the product trustworthy. A rebuild that answers without pointing back to the sources loses the main point.
- The reference has no single "output style" picker. Style is split between chat settings (style and length) and the Studio formats. The scope file's "choose an output style" merges these into one simpler control.
- Source handling is the heavy part of the reference: PDF parsing, audio transcription, YouTube transcripts, and web scraping each need their own tooling. Plain text is the only source type that needs none.
- Export in the reference leans on Google's own apps (Docs, Sheets). A standalone build needs a plain file download instead.
- The product was renamed from NotebookLM to Gemini Notebook in 2026. Most public write-ups still use the old name, and published plan prices and limits differ between sources.
