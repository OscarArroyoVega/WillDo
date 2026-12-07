# Design

## Context

See proposal.md for the reason. The facts that shape the approach:

- `OutputPanel.jsx` keeps the id of the open output in `active` and draws the output in an `.artifact` box at the bottom of the column, with Copy and Download under it.
- The app already has one window: `EvidenceDialog.jsx`, a native `<dialog>` opened with `showModal()`. Its heading and Close stay in place while the text scrolls. It is rendered once, in `JobWorkspacePage.jsx`.
- `Markdown.jsx` draws a reference number as a button only when it is given `onReference`. Without it, the number is left as plain text, "[1]".
- `SlideDeck.jsx` sizes each slide from the width of its list (`100cqi * 9 / 16`).
- The frontend has no tests. `npm run build` is the only automated check. The components carry `data-testid` values such as `output-box`, `artifact-kind`, `slides` and `slide`, but no test in the repository reads them today.
- The design rules are M07: 1px ink lines, square corners, no shadows, 44px buttons.

## Goals / Non-Goals

**Goals:**

- One window for every kind of output, built the same way as the source text window.
- A printed page that is clean in every browser and still shows the evidence.
- No change to the API, to saved data or to the download files.

**Non-Goals:**

- A PDF made by the app. The browser's print dialog saves a PDF.
- Editing an output in the window.
- A slide-by-slide presenter view.
- Deleting or renaming saved outputs.

## Decisions

### 1. A native `<dialog>`, in a new `OutputDialog.jsx`

The window is a modal `<dialog>`, like `EvidenceDialog`. `OutputPanel` renders it when `active` names an output, and `onClose` clears `active`. Copy, Download, the exported text and their error and "Copied" state move from `OutputPanel` into the new component. It is given a `key` of the output id, so its state starts fresh for each output.

Why: the browser gives focus trapping, Escape, the backdrop and focus return for free, and the app already uses this pattern. The alternative, a hand-built overlay `div`, would need all of that written and tested by hand.

Reference numbers need no new work. A modal dialog opened later sits above one opened earlier, so the source text window opens on top of the output, and Escape closes only the top one.

One case needs care: an output can finish generating while the source text window is open. Opening the output then would put it on top, and the source text window would stay underneath for every later reference number. So `OutputPanel` holds a new output in `waiting` and opens it only when the source text window is closed. `JobWorkspacePage` tells it so with `sourceTextOpen`.

Copy has an old way for browsers without `navigator.clipboard` (for example on plain http): a hidden text box that is selected and copied. A modal dialog lets nothing outside it take focus, so `copyText` puts that box inside the dialog, not in `<body>`.

### 2. Size and layout

- Text outputs: `min(94vw, 820px)` wide. Presentations: `min(94vw, 1080px)` wide. Both at most `90vh` tall.
- Header: the kind as a small label (keeps `data-testid="artifact-kind"`, and names the window for screen readers), the date under it, Close on the right. The kind is not a heading, so the document's own first heading stays the first heading in the window.
- Body: scrolls. Slides are drawn two to a row from 800px of screen width and one to a row below that.
- Footer: stays in place. Copy, Print, Download as 44px white buttons, with any error above them.

Why two widths: 15px text is hard to read on lines much wider than 740px, but slides gain from the extra room. Why two slides to a row: slide text has a fixed size, so one slide per row at 1000px would be mostly empty.

### 3. Print from a separate, plain print sheet

While printing, the component renders a second copy of the output into a `div.print-sheet` that is a direct child of `<body>` (a React portal). Print CSS hides every other child of `<body>` and shows the sheet as normal page flow. The sheet holds the kind, the content, and a "Sources" list built from the citations: number, title, location and passage. It passes no `onReference`, so reference numbers print as "[1]".

The sheet is mounted only during printing. The component listens to the window's `beforeprint` and `afterprint` events. `beforeprint` mounts the sheet synchronously (`flushSync`) and `afterprint` removes it. The Print button only calls `window.print()`. This way the browser's own print command gives the same pages as the button.

While printing, the document title is set to the output's first heading and put back afterwards. Browsers use the title as the suggested file name for "Save as PDF".

Alternatives considered:

- Print the dialog itself with print CSS. A modal dialog is drawn in the browser's top layer with a fixed position and a height limit. Browsers repeat or cut fixed content when printing. It would need per-browser fixes.
- Keep the sheet mounted all the time and hidden on screen. It would duplicate every `data-testid` inside the slides and break tests that look them up.
- Open a new browser window with the output and print that. Pop-up blockers stop it, and the styles would have to be copied over.

### 4. Print details

- On paper the slides are plain blocks, one under the other, with `break-inside: avoid`. Each takes its 16:9 shape from `aspect-ratio`, not from the width of the list as on screen, and grows when its text needs more room.
- The slide cover keeps its pale yellow with `print-color-adjust: exact`.
- The "Sources" heading is left out when there are no citations. The text for Copy and Download leaves it out too.

### 5. The saved row

A row no longer expands in place, so `aria-expanded` is replaced by `aria-haspopup="dialog"`. The bold style of the open row is removed: the row is behind the window while its output is open.

## Risks / Trade-offs

- [The print layout cannot be checked by the build] → Check the print preview by hand in a Chromium browser and in Firefox, for a summary and a presentation.
- [Safari fires `beforeprint` only from version 13] → Older versions would print the workspace page as today. Accepted.
- [A browser test written later may expect the output inside `output-box`] → No test in the repository uses these `data-testid` values today: the gateway tests call the API only. The window keeps the same values (`artifact-kind`, `slides`, `slide`), but it is no longer inside the column.
- [Two open windows, output and source text] → This is standard `<dialog>` stacking. Check Escape and focus return by hand.

## Migration Plan

Frontend only. Deploy the new bundle. To roll back, deploy the previous bundle. No data changes.
