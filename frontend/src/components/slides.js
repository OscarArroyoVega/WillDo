// Splits a saved presentation into its deck title and its slides. The server
// asks the model for "# deck title", then one "## heading" per slide with
// "- " bullets under it. Older saved decks numbered their headings
// ("Slide 1: ..."), so that prefix is dropped here.
//
// Returns { title, slides: [{ title, lines: [{ text, bullet }] }] }. Reference
// markers like [2] stay in the text.
const LIST_MARK = /^([-*•]|\d+[.)])\s+/;

export function toSlides(output) {
  const plain = (text) => text.replaceAll('**', '').trim();
  let title = '';
  let slide = null;
  const slides = [];

  for (const raw of String(output.content || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^-{3,}$/.test(line)) continue;

    const heading = line.match(/^(#{1,6})\s+(.+)/);
    if (heading && heading[1].length === 1 && !title && !slides.length) {
      title = plain(heading[2]);
      continue;
    }
    if (heading) {
      slide = { title: plain(heading[2]).replace(/^slide\s+\d+\s*[:.–-]\s*/i, ''), lines: [] };
      slides.push(slide);
      continue;
    }
    // Text before the first slide heading gets a slide of its own.
    if (!slide) {
      slide = { title: title || output.title, lines: [] };
      slides.push(slide);
    }
    slide.lines.push({ text: plain(line.replace(LIST_MARK, '')), bullet: LIST_MARK.test(line) });
  }

  return { title: title || output.title, slides };
}
