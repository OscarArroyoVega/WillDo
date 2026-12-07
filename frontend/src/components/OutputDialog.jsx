import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import Markdown from './Markdown.jsx';
import SlideDeck from './SlideDeck.jsx';
import { copyText, downloadFile } from './download.js';
import { ErrorMessage, secondaryButtonClass } from './ui.jsx';

// A window with one saved output. The kind and Close stay at the top and the
// actions at the bottom, while the output scrolls between them.
//
// A reference number opens the source text window on top of this one.
// Printing uses a separate plain copy of the output: see PrintSheet below.
export default function OutputDialog({ output, onReference, onClose }) {
  const dialog = useRef(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [printing, setPrinting] = useState(false);
  const isSlides = output.title === 'Presentation';

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);

  // The print sheet exists only while the browser prints. These two events
  // also fire for the browser's own print command, so Ctrl+P gives the same
  // pages as the Print button.
  useEffect(() => {
    let pageTitle = null;
    const before = () => {
      // Browsers suggest the page title as the file name for "Save as PDF".
      if (pageTitle === null) pageTitle = document.title;
      document.title = documentTitle(output);
      // The sheet must be on the page before the browser lays it out.
      flushSync(() => setPrinting(true));
    };
    const after = () => {
      if (pageTitle !== null) document.title = pageTitle;
      pageTitle = null;
      setPrinting(false);
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
      if (pageTitle !== null) document.title = pageTitle;
    };
  }, [output]);

  // The text for Copy and Download. Like the printed page, it has no
  // "Sources" heading when the output cites nothing.
  function exportedText() {
    if (output.citations.length === 0) return output.content;
    return (
      output.content +
      '\n\n## Sources\n\n' +
      output.citations
        .map((ref) => `[${ref.number}] ${ref.title} · ${ref.locator}\n> ${ref.excerpt}`)
        .join('\n\n')
    );
  }

  async function copy() {
    setError('');
    if (await copyText(exportedText(), dialog.current)) setCopied(true);
    else setError('Copy failed. Download the file instead.');
  }

  async function download() {
    setError('');
    try {
      if (isSlides) {
        const { downloadPresentation } = await import('./presentation.js');
        await downloadPresentation(output);
      } else {
        downloadFile({
          filename: output.title.replace(/[^\p{L}\p{N}-]+/gu, '-') + '.md',
          mime_type: 'text/markdown',
          content: exportedText(),
        });
      }
    } catch {
      setError('The download failed. Try again.');
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="output-kind"
      onClose={onClose}
      className={`output-dialog${isSlides ? ' output-dialog-wide' : ''}`}
      data-testid="output-dialog"
    >
      <header>
        <div>
          <p className="overline" id="output-kind" data-testid="artifact-kind">
            {output.title}
          </p>
          <p className="location">Saved {new Date(output.created_at).toLocaleDateString()}</p>
        </div>
        <form method="dialog">
          <button className="quiet">Close</button>
        </form>
      </header>
      {/* tabIndex lets the keyboard scroll the output. */}
      <div className="output-dialog-body" tabIndex={0} data-testid="output-content">
        {isSlides ? (
          <SlideDeck output={output} onReference={onReference} />
        ) : (
          <Markdown text={output.content} citations={output.citations} onReference={onReference} />
        )}
      </div>
      <footer>
        <ErrorMessage message={error} testId="output-error" />
        <div className="output-dialog-actions">
          <button className={secondaryButtonClass} onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button className={secondaryButtonClass} onClick={() => window.print()}>
            Print
          </button>
          <button className={secondaryButtonClass} onClick={download}>
            {isSlides ? 'Download slides' : 'Download'}
          </button>
        </div>
      </footer>
      {printing && createPortal(<PrintSheet output={output} isSlides={isSlides} />, document.body)}
    </dialog>
  );
}

// What goes on paper: the output, then its source passages. It sits directly
// under <body>, and the print rules in index.css hide everything else.
// Reference numbers are plain text here, because paper cannot be clicked.
function PrintSheet({ output, isSlides }) {
  return (
    <div className="print-sheet" data-testid="print-sheet">
      <p className="overline">{output.title}</p>
      {isSlides ? (
        <SlideDeck output={output} />
      ) : (
        <Markdown text={output.content} citations={output.citations} />
      )}
      {output.citations.length > 0 && (
        <section className="print-sources">
          <h2>Sources</h2>
          <ol>
            {output.citations.map((ref, index) => (
              <li key={index}>
                <p>
                  {ref.number != null && <strong>[{ref.number}] </strong>}
                  {[ref.title, ref.locator].filter(Boolean).join(' · ')}
                </p>
                {ref.excerpt && <blockquote dir="auto">{ref.excerpt}</blockquote>}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

// The document's own first heading, or else its kind.
function documentTitle(output) {
  const heading = String(output.content || '').match(/^#{1,6}\s+(.+)$/m);
  return heading ? heading[1].replaceAll('**', '').trim() : output.title;
}
