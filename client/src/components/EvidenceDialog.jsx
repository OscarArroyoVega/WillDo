import { useEffect, useRef } from 'react';

// A window with the text of a source. The heading and Close stay in place
// while the text scrolls.
//
// `reference` holds label, title and locator, plus one of:
// - text, start, end: the whole source, with the passage an answer used
//   highlighted and scrolled into view;
// - text: the whole source, opened from the Sources column;
// - excerpt: only the saved passage, when the source itself is gone. `note`
//   says why.
export default function EvidenceDialog({ reference, onClose }) {
  const dialog = useRef(null);
  const body = useRef(null);
  const passage = useRef(null);

  useEffect(() => {
    if (!reference) return;
    // The window stays open while the full text replaces the saved passage.
    if (!dialog.current.open) dialog.current.showModal();
    // Bring the highlighted passage into view, a little below the top.
    const box = body.current;
    const mark = passage.current;
    box.scrollTop = mark ? Math.max(0, mark.offsetTop - box.clientHeight / 4) : 0;
  }, [reference]);

  if (!reference) return null;

  const { text, start, end, excerpt } = reference;
  const located = text && Number.isInteger(start) && end > start;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="evidence-heading"
      onClose={onClose}
      className="evidence-dialog"
      data-testid="evidence-dialog"
    >
      <header>
        <div>
          <p className="overline">{reference.label || 'Source reference'}</p>
          <h2 id="evidence-heading">{reference.title}</h2>
          <p className="location">{reference.locator || 'Original source'}</p>
        </div>
        <form method="dialog">
          <button className="quiet" autoFocus>
            Close
          </button>
        </form>
      </header>
      {reference.note && (
        <p className="evidence-note" data-testid="evidence-note">
          {reference.note}
        </p>
      )}
      {/* dir="auto" lets text in a right-to-left language line up correctly.
          tabIndex lets the keyboard scroll the text. */}
      <blockquote ref={body} dir="auto" tabIndex={0} data-testid="evidence-text">
        {located ? (
          <>
            {text.slice(0, start)}
            <mark ref={passage} data-testid="evidence-passage">
              {text.slice(start, end)}
            </mark>
            {text.slice(end)}
          </>
        ) : text ? (
          text
        ) : excerpt ? (
          <mark data-testid="evidence-passage">{excerpt}</mark>
        ) : (
          'This older answer saved a source title only.'
        )}
      </blockquote>
    </dialog>
  );
}
