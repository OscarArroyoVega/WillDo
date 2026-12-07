# Proposal

## Why

A saved output opens inside the Outputs column, which is the narrowest column of the workspace. A summary becomes a long thin strip and a presentation shows slides about 300 px wide. The output is the thing the user came for, so it should be easy to read, and there is no way to print it today.

## What Changes

- Opening a saved output shows it in a large window over the workspace, instead of in a box inside the Outputs column. The box in the column is removed.
- A new output opens in the same window as soon as it is generated.
- The window has **Copy**, **Print** and **Download**, and **Close**. Copy and Download move from the column into the window and do what they do today: Download gives a Markdown file, or a PowerPoint file for a presentation.
- **Print** is new. The printed page holds the output and, after it, the numbered source passages. Nothing else of the workspace is printed. The browser's own print dialog also offers "Save as PDF", so this is the way to get a PDF.
- Reference numbers inside the window still open the source text window, on top of the output.
- A failed copy or download is reported inside the window, where the user is looking.
- The Outputs row of `docs/specs/design.md` and step 5 of `docs/specs/prd.md` are updated to say the same.

Nothing changes in the API, the database or the saved outputs themselves. Existing outputs open in the new window with no migration.

Assumptions made, to be corrected in review if wrong:

- The window replaces the box in the column. The two are not kept side by side.
- Download keeps today's file types. No separate "Download PDF" button is added, because Print already covers it.

## Capabilities

### New Capabilities

- `saved-outputs`: how a saved output is opened, read, copied, printed and downloaded in the workspace. This change writes only the requirements for the behaviour it touches. Generating outputs and creating output types are not covered yet.

### Modified Capabilities

None.

## Impact

- `frontend/src/components/OutputPanel.jsx`: the inline box and its Copy and Download buttons are removed. A saved row opens the window.
- `frontend/src/components/OutputDialog.jsx`: new. The window, its actions and the print layout.
- `frontend/src/index.css`: styles for the window and the print rules. The `.artifact` rules that only served the inline box are removed.
- `docs/specs/design.md`, `docs/specs/prd.md`: the wording for Outputs.
- `gateway/`: no change. No new dependency.
- The four workflow checks: populated Jobbook data and source isolation are not touched, because no data or request changes. Grounding is touched: citations must stay visible and clickable in the window and must appear on the printed page. The creator flow is touched at its last step: an output made from a custom type opens in the window like any other.
