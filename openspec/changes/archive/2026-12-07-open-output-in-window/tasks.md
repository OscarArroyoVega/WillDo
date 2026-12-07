# Tasks

## 1. The output window

- [x] 1.1 Create `frontend/src/components/OutputDialog.jsx`: a modal `<dialog>` with the kind and date in the header, Close, a scrolling body that draws `SlideDeck` for a presentation and `Markdown` otherwise, and a footer. Verify: `npm run build` in `frontend/` succeeds.
- [x] 1.2 Move Copy, Download, the exported text and their error and "Copied" state from `OutputPanel.jsx` into the window. Show the error inside the window. Verify: in the running app, Copy and Download give the same text and files as before the change.
- [x] 1.3 In `OutputPanel.jsx`, remove the inline `.artifact` box, render the window when a row is picked or an output is generated, and replace `aria-expanded` on the row with `aria-haspopup="dialog"`. Verify: picking a row opens the window, Escape closes it, focus returns to the row, and the column shows only tiles and the list.
- [x] 1.4 Add the window styles to `frontend/src/index.css` following M07 (1px ink lines, square corners, no shadow, 44px buttons): 820px wide for text, 1080px for presentations, at most 90vh tall, slides two to a row from 800px of screen width. Remove the `.artifact` rules that no longer apply. Verify: at a desktop width and at a 375px-wide screen the window fits and the page does not scroll sideways.
- [x] 1.5 Verify citations in the window: a reference number opens the source text window on top, and closing it returns to the output, still open.
- [x] 1.6 Update the Outputs row of `docs/specs/design.md` and step 5 of `docs/specs/prd.md` to describe the window and its Copy, Print and Download actions. Verify: both files describe what the app now does and no longer mention the outlined box in the column.

## 2. Print

- [x] 2.1 Add the print sheet to `OutputDialog.jsx`: mounted as a direct child of `<body>` on `beforeprint`, removed on `afterprint`, holding the kind, the content without clickable references, and a "Sources" list (left out when there are no citations). Set the document title to the output's first heading while printing. Add the Print button, which calls `window.print()`. Verify: `npm run build` succeeds.
- [x] 2.2 Add the print rules to `index.css`: hide every child of `<body>` except the print sheet, keep a slide on one page, keep the cover's yellow. Verify: the print preview of a summary shows the summary and its Sources list and nothing of the workspace.
- [x] 2.3 Verify the print preview of a presentation: every slide is whole on its page and the Sources list follows.
- [x] 2.4 Verify that the browser's own print command (Ctrl+P) with the window open gives the same pages as the Print button, and that after printing the screen is as it was.

## 3. Whole-flow checks

- [x] 3.1 Check the creator flow from start to end: create a type with **New output**, generate from it, and confirm the output opens in the window with Copy, Print and Download.
- [x] 3.2 Check an output saved before this change (for example one on a migrated Jobbook project): it opens in the window with its citations.
- [x] 3.3 Run `openspec validate --all` from the repository root and `npm run build` in `frontend/`. Both pass.

## 4. After review (2026-12-07)

- [x] 4.1 Owner's decision: a new output takes the place of a saved output that is open when it becomes ready. Write this into the spec, and in `OutputPanel.jsx` put focus on the shown output's row when a window that opened by itself is closed. Verify: `npm run build` in `frontend/` succeeds.
- [x] 4.2 Check in the running app: open a saved output while another is generating; the new one takes its place; after Close, focus is on the new output's row. Done on 2026-12-07, also with the source text window open while the new output became ready: that window stayed, and the new output showed once it was closed.

## Workflow follow-up

- Run the `reviewer` subagent on the diff before committing.
- Archive the change after review, so `openspec/specs/saved-outputs/spec.md` is created.
