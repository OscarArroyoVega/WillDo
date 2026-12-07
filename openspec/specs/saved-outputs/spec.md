# Saved Outputs Specification

## Purpose

Describes how a project owner opens a saved output in the workspace and reads, copies, prints and downloads it, with its citations kept visible.

## Requirements

### Requirement: A saved output opens in a window
The workspace SHALL show a saved output in a window over the workspace, larger than the Outputs column. The Outputs column SHALL list saved outputs and SHALL NOT show the content of one. The window SHALL show the kind of the output, and SHALL show a presentation as slides.

#### Scenario: Open from the list
- **WHEN** the user picks a row under "Saved outputs"
- **THEN** a window opens with that output's kind and its full content
- **AND** the Outputs column still shows only the tiles and the list

#### Scenario: A new output opens at once
- **WHEN** the user picks a tile and the output is generated
- **THEN** the new output is added to the top of the list and opens in the window

#### Scenario: A new output is ready while the source text window is open
- **WHEN** the output is generated while the user has the source text window open
- **THEN** the new output is added to the top of the list and the source text window stays as it is
- **AND** the output opens in the window when the user closes the source text window

#### Scenario: A new output is ready while another output is open
- **WHEN** the output is generated while the user has a saved output open in the window
- **THEN** the new output takes its place in the window
- **AND** the output that was open stays in the list

#### Scenario: An output made from a custom type
- **WHEN** the user generates an output from a type they created
- **THEN** it opens in the same window with the same actions

#### Scenario: A presentation
- **WHEN** the user opens a saved presentation
- **THEN** the window shows the cover and one card per slide

#### Scenario: A narrow screen
- **WHEN** the window opens on a phone-sized screen
- **THEN** it fits the screen width and the page does not scroll sideways

### Requirement: The window closes without losing anything
The user SHALL be able to close the window with a Close control or the Escape key. Closing SHALL return to the workspace as it was, and the output SHALL stay in the list.

#### Scenario: Close and reopen
- **WHEN** the user closes the window and picks the same row again
- **THEN** the same output opens again

#### Scenario: Keyboard
- **WHEN** the window is open and the user presses Escape
- **THEN** the window closes and focus returns to the row that opened it

#### Scenario: Close a window that opened by itself
- **WHEN** the user closes the window of an output that opened when it was generated
- **THEN** focus goes to that output's row in the list

### Requirement: Citations stay live in the window
Reference numbers in an output shown in the window SHALL open the source text window on top of the output. Closing the source text window SHALL return to the output, still open, unless a new output became ready in the meantime. In that case the new output SHALL be shown.

#### Scenario: Open a reference from an output
- **WHEN** the user picks a reference number in the open output
- **THEN** the source text window opens with the cited passage highlighted

#### Scenario: Return to the output
- **WHEN** the user closes the source text window
- **THEN** the output window is still open at the same place

#### Scenario: A new output became ready while reading a source
- **WHEN** the user opened a reference from a saved output, a new output was generated meanwhile, and the user closes the source text window
- **THEN** the new output is shown in the window instead of the saved one

### Requirement: An output can be printed
The window SHALL offer a Print action that opens the browser's print dialog. The printed pages SHALL hold the output followed by its numbered source passages, and nothing else of the workspace. A slide SHALL NOT be split across two pages.

#### Scenario: Print a text output
- **WHEN** the user picks Print on a summary
- **THEN** the print preview shows the summary, then a "Sources" list with each reference number, source title, location and passage
- **AND** the preview shows no columns, buttons or top bar

#### Scenario: Print a presentation
- **WHEN** the user picks Print on a presentation
- **THEN** the preview shows the slides, each whole on its page, then the "Sources" list

#### Scenario: The browser's own print command
- **WHEN** the window is open and the user starts printing from the browser menu or keyboard
- **THEN** the same pages are printed as with the Print action

#### Scenario: An output with no citations
- **WHEN** the user prints an output that cites nothing
- **THEN** the pages hold the output and no empty "Sources" heading

### Requirement: An output can be copied and downloaded from the window
The window SHALL offer Copy and Download. Copy SHALL put the output and its source passages on the clipboard as text. Download SHALL save a Markdown file with the source passages, or, for a presentation, a PowerPoint file with the passages in the speaker notes. The copied text and the Markdown file SHALL NOT hold an empty "Sources" heading.

#### Scenario: Download a text output
- **WHEN** the user picks Download on a summary
- **THEN** a Markdown file is saved that holds the summary and its source passages

#### Scenario: Download a presentation
- **WHEN** the user picks Download slides on a presentation
- **THEN** a PowerPoint file is saved

#### Scenario: Copy
- **WHEN** the user picks Copy
- **THEN** the text is on the clipboard and the button says so

#### Scenario: Copy or download an output with no citations
- **WHEN** the user picks Copy or Download on a text output that cites nothing
- **THEN** the text holds the output and no "Sources" heading

### Requirement: A failed action is reported in the window
When Copy or Download fails, the window SHALL show the reason inside the window and SHALL stay open with the output unchanged.

#### Scenario: Download fails
- **WHEN** the download cannot be made
- **THEN** an error message appears inside the window
- **AND** the output is still shown and the user can try again
