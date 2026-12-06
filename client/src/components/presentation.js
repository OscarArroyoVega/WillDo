import pptxgen from 'pptxgenjs';
import { toSlides } from './slides.js';

// The same colours the screen uses (see index.css): black ink on white, and
// the pale yellow for the cover.
const YELLOW = 'F3F2D8';
const PAPER = 'FFFFFF';
const INK = '111111';

// Builds an editable PowerPoint deck: a title slide, then one slide per
// heading. The text on a slide keeps its reference numbers, and the exact
// source passages for those numbers go in that slide's speaker notes.
export function buildDeck(output) {
  const { title, slides } = toSlides(output);
  const deck = new pptxgen();
  deck.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 inches
  deck.title = title;
  deck.author = 'WillDo';

  const cover = deck.addSlide();
  cover.background = { color: YELLOW };
  cover.addText(title, {
    x: 0.8,
    y: 2.2,
    w: 11.7,
    h: 2.4,
    fontFace: 'Georgia',
    fontSize: 44,
    color: INK,
    valign: 'middle',
    fit: 'shrink',
    margin: 0,
  });
  cover.addText('Sources for each slide are in the speaker notes.', {
    x: 0.8,
    y: 6.5,
    w: 11.7,
    h: 0.4,
    fontFace: 'Arial',
    fontSize: 14,
    color: INK,
    margin: 0,
  });

  slides.forEach((slide, index) => {
    const page = deck.addSlide();
    page.background = { color: PAPER };
    // A thin rule under the heading, as on screen.
    page.addShape('line', { x: 0.8, y: 1.85, w: 11.8, h: 0, line: { color: INK, width: 1 } });
    page.addText(slide.title, {
      x: 0.8,
      y: 0.55,
      w: 11.8,
      h: 1.2,
      fontFace: 'Georgia',
      fontSize: 32,
      color: INK,
      valign: 'middle',
      fit: 'shrink',
      margin: 0,
    });
    if (slide.lines.length)
      page.addText(
        slide.lines.map((line) => ({
          text: line.text,
          options: { bullet: line.bullet, breakLine: true },
        })),
        {
          x: 0.8,
          y: 2.0,
          w: 11.8,
          h: 4.6,
          fontFace: 'Arial',
          fontSize: 22,
          color: INK,
          valign: 'top',
          fit: 'shrink',
          paraSpaceAfter: 12,
          margin: 0,
        },
      );
    page.addText(`${index + 1} / ${slides.length}`, {
      x: 11.3,
      y: 6.85,
      w: 1.3,
      h: 0.35,
      fontFace: 'Arial',
      fontSize: 12,
      color: INK,
      align: 'right',
      margin: 0,
    });

    const shown = slide.title + ' ' + slide.lines.map((line) => line.text).join(' ');
    const numbers = new Set([...shown.matchAll(/\[(\d+)\]/g)].map((m) => +m[1]));
    const notes = output.citations
      .filter((ref) => numbers.has(ref.number))
      .map((ref) => `[${ref.number}] ${ref.title} · ${ref.locator}\n${ref.excerpt}`);
    if (notes.length) page.addNotes(notes.join('\n\n'));
  });

  return deck;
}

export async function downloadPresentation(output) {
  await buildDeck(output).writeFile({ fileName: 'WillDo-presentation.pptx' });
}
