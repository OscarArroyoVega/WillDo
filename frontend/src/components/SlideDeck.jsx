import Markdown from './Markdown.jsx';
import { toSlides } from './slides.js';

// Shows a saved presentation as slides: a cover, then one card per slide,
// in the same layout and colours as the PowerPoint download.
// Reference numbers stay clickable.
export default function SlideDeck({ output, onReference }) {
  const { title, slides } = toSlides(output);
  const text = (value) => (
    <Markdown text={value} citations={output.citations} onReference={onReference} compact />
  );

  return (
    <ol className="slides" data-testid="slides" aria-label={`${title}: ${slides.length} slides`}>
      <li className="slide slide-cover">
        <div className="slide-title" role="heading" aria-level={4}>
          {title}
        </div>
        <small>{slides.length} slides</small>
      </li>
      {slides.map((slide, index) => (
        <li key={index} className="slide" data-testid="slide">
          <div className="slide-title" role="heading" aria-level={4}>
            {text(slide.title)}
          </div>
          {text(slide.lines.map((line) => (line.bullet ? '- ' : '') + line.text).join('\n'))}
          <small aria-hidden="true">
            {index + 1} / {slides.length}
          </small>
        </li>
      ))}
    </ol>
  );
}
