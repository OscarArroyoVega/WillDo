# WillDo · brand specification

This file says what WillDo looks and sounds like. The rules for each screen are in [design.md](design.md). The static mockup [WillDo-M08-reference.html](WillDo-M08-reference.html) shows both applied.

The look is adapted from one style reference: [CRM System for online shop](https://www.behance.net/gallery/202434481/CRM-System-for-online-shop-UhUI-Design-Dashboard) by Alina Frolenkova. The five colours and the typeface come from its colour and typography board. The shapes are measured from its dashboard screens. Everything about what the colours mean in WillDo, the mark, the voice and the contrast fixes is ours.

## What the brand has to say

WillDo takes a project owner from approved sources to a cited answer to a document they can send. The existing cover line says it: **From source to decision.**

Three traits follow from the product, and each one has a visible consequence.

| Trait | What it means | How it shows |
| --- | --- | --- |
| Checkable | Every claim leads to the passage it came from. | Reference numbers are always visible and always open the source. Nothing decorative looks like a reference. |
| Calm | The work is reading and deciding, often under deadline. | Soft tinted surfaces, no shadows, no gradients on controls, one accent colour, a lot of space. |
| Direct | The product does what its name says. | One ink-black action per form. Labels are verbs. The mark is an arrow. |

## Name and mark

- The name is **WillDo**: one word, capital W and D. Not "Will Do", "Willdo" or "WILLDO".
- The wordmark is the name in Urbanist Bold, letter spacing -0.02em, in ink.
- The mark is an ink circle holding a paper-coloured arrow that points up and to the right. It sits to the left of the wordmark. Its diameter is 1.25 times the wordmark's font size (28px beside 22px type) and the gap is 8px at that size. Alone, it is the favicon and the app icon.
- Keep clear space around the lockup equal to the mark's radius. The smallest size is 20px for the mark.
- The lockup is ink on any of the light surfaces, or paper on ink. It never takes a tint colour, an outline or a pattern.

The mark is a proposal made for this specification. The current favicon (three lines on an ink square) stays until the restyle is built.

## Colour

Five colours from the reference, plus three that WillDo needs.

| Name | Value | Role in WillDo |
| --- | --- | --- |
| Eerie Black (ink) | `#212121` | Text, lines, icons, the one main action of a form, the active navigation pill. |
| Ghost White (canvas) | `#F6F5FA` | The page behind everything. |
| Paper | `#FDFDFD` | Cards, tiles, inputs, the top bar and the chat panel. Sampled from the reference's white cards; it is not on its colour board. |
| Alice Blue | `#D8DFE9` | Sources: what goes in. |
| Honeydew | `#CFDECA` | Outputs: what comes out. |
| Vanilla | `#EFF0A3` | Attention: the user's own question, the selected answer, the cited passage, hover, callouts. |
| Muted | `#55555A` | Secondary text. Ours: the reference's grey (`#7A797E`) reaches only 3.1:1 on Honeydew. |
| Error | `#B3261E` | Error text and the line around a failed field. Kept from the previous design. |

Rules:

- A tint is a place, not a decoration. Blue always means sources and green always means outputs, on every screen. Do not rotate tints across a row of cards to make it colourful.
- Vanilla is the only accent. One screen has few vanilla things, and each one answers "what is selected or cited here?".
- A part inside a blue card that needs to stand apart uses the deeper blue `#C5CDD4`. Do not put muted or error text on it.
- No other colours, no opacity steps of the tints, no dark theme. The reference shows none.
- Colour is never the only cue. A selected answer says "Selected for outputs". A source says its kind in words.

Contrast, measured (WCAG 2.1 ratio):

| Text | Canvas | Paper | Alice Blue | Honeydew | Vanilla |
| --- | --- | --- | --- | --- | --- |
| Ink `#212121` | 14.8 | 15.8 | 12.0 | 11.5 | 13.5 |
| Muted `#55555A` | 6.8 | 7.3 | 5.5 | 5.3 | 6.2 |
| Error `#B3261E` | 6.0 | 6.4 | 4.9 | 4.7 | 5.5 |

Paper text on ink is 15.8. The tints differ from the canvas by about 1.2:1, so a tint alone never marks something as a control: a control has a text label, an icon or a 1px ink line.

## Type

One family: **Urbanist**, in Regular (400), Medium (500) and Bold (700). It is free under the SIL Open Font License and is loaded from Google Fonts. The fallback is the system sans serif. It replaces both Besley and Instrument Sans.

| Style | Size / line height | Weight | Used for |
| --- | --- | --- | --- |
| Cover | 40 to 72px / 1.1 | 400 | The public cover headline only. |
| Display | 36px / 1.2 | 400 | Page titles: "Your projects", login, sign-up. |
| Title | 24px / 1.3 | 500 | Panel titles, dialog titles, slide headings. |
| Body | 16px / 1.6 | 400 | Answers, questions, form text, saved outputs. |
| Secondary | 14px / 1.5 | 400 | Meta lines, the row under an answer, the email in the top bar. |
| Label | 13px / 1.3 | 500 | Small labels over a group, the kind of a source, chips. |

Rules:

- Large type is light and small type is firm: Regular from 36px up, Medium for titles and labels, Bold only for the wordmark and for emphasis inside running text.
- Sentence case everywhere. No uppercase labels and no wide letter spacing; the reference has neither.
- Display, Title and Body are the reference's 36 / 24 / 20px scale with the body brought down to 16px, because its 20px is sized for a presentation board, not for a column of answers.
- Urbanist is a geometric face with small apertures. Keep body text at 16px or larger with a 1.6 line height, and keep answers to 760px wide. Nothing a user has to read is set below 13px.

## Shape

- Everything is rounded and nothing has a shadow. Depth comes from a tint sitting on the canvas, or paper sitting on a tint.
- Radii: 999px for pills and circles (buttons, inputs, chips, reference numbers), 4px for a check box, 20px for panels and cards, 16px for tiles and rows inside a panel, 12px for a part nested inside a tile, 32px for large artwork on the cover.
- Lines are 1px. An ink line means "you can act on this": it goes around buttons, inputs and chips. A hairline (ink at 14% opacity) only separates two parts of the same surface.
- Spacing steps are 4, 8, 12, 16, 24, 32 and 48px. Panels sit 16px apart and 16px from the edge of the page.

## Icons

- Line icons on a 24px grid, 1.5px stroke, round caps and joins, drawn in ink. No filled or two-colour icons.
- An icon that is a control sits in a 44px circle: a 1px ink line for an ordinary action, solid ink with a paper icon for the main one.
- The arrow pointing up and to the right means "open this" or "go". It is in the mark, at the right of a row or card that opens something, and after the cover's action. Do not use it for anything else.

## Patterns

Three fills from the reference's charts carry state without adding a colour. Each has one meaning.

| Pattern | Built as | Means |
| --- | --- | --- |
| Fade | Ink fading to nothing, top to bottom. | Done, or the largest share. |
| Hatch | 2px diagonal ink lines at 135 degrees, 9px apart, at 10 to 18% opacity. | Not available yet: "Coming soon" tiles. |
| Dots | 1.4px ink dots on a 9px grid. | In progress. |

Patterns are for states and for the cover artwork. They never sit behind running text longer than a tile label.

## Recurring devices

- **Callout pill.** A vanilla pill with an ink circle and a paper icon at its left, and one or two lines of 14px text. For the one thing a user must not miss in a form, such as what a connection will transfer. At most one per view.
- **Chip in a headline.** On the cover only, a tint circle the height of a capital letter, holding a line icon, set between two words of the headline. One per headline.
- **Greeting.** A page that lists the user's work can open with one plain sentence in Display size.

## Voice

WillDo writes the way the interface behaves: short, specific, and never more certain than the evidence.

| Rule | Write | Not |
| --- | --- | --- |
| Say what the button does. | Approve import | Continue |
| Name the thing, in the user's words. It is a project, never a job. | New project | Create workspace |
| Say what happened and what was kept. | The video has no captions. Your link is still in the form. | Something went wrong. |
| Admit a gap plainly. | The sources do not say. | I could not find enough information to answer this confidently. |
| No exclamation marks, no "please", no "successfully". | Saved. | Your output was saved successfully! |
| Sentence case, and a full stop only on a full sentence. | Coming soon | Coming Soon. |

## Do not

- Do not add a colour, a second typeface, a shadow or a gradient on a control.
- Do not use a tint for something other than its place: no green sources, no blue outputs.
- Do not draw square corners or 1px ink lines around panels. That was the previous design.
- Do not use the people photographs, device mockups or sample figures from the reference. They belong to its author.
