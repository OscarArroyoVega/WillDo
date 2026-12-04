import pptxgen from 'pptxgenjs';

// The studio prompts for one Markdown heading per slide. Keep cited text
// visible on the slide and put its exact evidence in the speaker notes.
export async function downloadPresentation(output) {
  const deck = new pptxgen();
  deck.layout = 'LAYOUT_WIDE';
  deck.title = output.title;
  deck.author = 'WillDo';
  const sections = [];
  let section;
  for (const raw of output.content.split(/\r?\n/)) {
    const line = raw.trim().replaceAll('**', '');
    if (!line || /^-{3,}$/.test(line)) continue;
    const heading = line.match(/^#{1,6}\s+(.+)/);
    if (heading || !section) {
      section = { title: heading?.[1] || output.title, lines: [] };
      sections.push(section);
    }
    if (!heading) section.lines.push(line.replace(/^[-*]\s+/, '• '));
  }
  for (const { title, lines } of sections) {
    const slide = deck.addSlide();
    slide.background = { color: 'F5F5EE' };
    slide.addText(title, {
      x: 0.65,
      y: 0.65,
      w: 12,
      h: 1.15,
      fontFace: 'Georgia',
      fontSize: 35,
      color: '19392F',
      fit: 'shrink',
      margin: 0,
    });
    slide.addText(lines.join('\n'), {
      x: 0.7,
      y: 2.1,
      w: 11.9,
      h: 4.7,
      fontFace: 'Arial',
      fontSize: 23,
      color: '253A30',
      fit: 'shrink',
      valign: 'top',
      paraSpaceAfter: 10,
      margin: 0,
    });
    const numbers = new Set(
      [...(title + ' ' + lines.join(' ')).matchAll(/\[(\d+)\]/g)].map((m) => +m[1]),
    );
    const notes = output.citations
      .filter((ref) => numbers.has(ref.number))
      .map((ref) => `[${ref.number}] ${ref.title} · ${ref.locator}\n${ref.excerpt}`);
    if (notes.length) slide.addNotes(notes.join('\n\n'));
  }
  await deck.writeFile({ fileName: 'WillDo-presentation.pptx' });
}
