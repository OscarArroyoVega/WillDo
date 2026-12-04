import { useEffect, useState } from 'react';
import Markdown from './Markdown.jsx';
import { copyText } from './download.js';
import { ErrorMessage, primaryButtonClass, secondaryButtonClass } from './ui.jsx';
import { styleLabel } from './outputStyles.js';

// Right panel: the output box. Shows one answer in full, with the style it
// was written in and the sources it used. `message` is null until the job
// has an answer.
export default function OutputPanel({ message, isLatest, exporting, error, onExport }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');

  // "Copied" goes back to "Copy" after two seconds.
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    setCopyError('');
    const ok = await copyText(message.content);
    if (ok) setCopied(true);
    else setCopyError('Could not copy. Select the text and copy it by hand.');
  }

  const citations = message ? message.citations || [] : [];

  return (
    <section
      data-testid="output-box"
      className="flex min-h-0 flex-col rounded-xl border border-neutral-200 bg-white"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-200 px-4 py-3">
        <h2 className="text-sm font-semibold">Output</h2>
        <div className="flex gap-2">
          <button
            type="button"
            data-testid="copy-button"
            disabled={!message}
            onClick={handleCopy}
            className={secondaryButtonClass}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            data-testid="export-button"
            disabled={!message || exporting}
            onClick={onExport}
            className={primaryButtonClass}
          >
            Export
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <ErrorMessage message={error || copyError} testId="output-error" />

        {!message ? (
          <p data-testid="output-empty" className="text-sm text-neutral-500">
            Results will appear here after you ask a question.
          </p>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span
                data-testid="output-style-label"
                className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"
              >
                {styleLabel(message.output_style)}
              </span>
              {!isLatest && <span className="text-xs text-neutral-500">Earlier answer</span>}
            </div>

            <div data-testid="output-content">
              <Markdown text={message.content} />
            </div>

            <div className="mt-6 border-t border-neutral-200 pt-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                Sources used
              </div>
              {/* Always present, and empty when the answer used no sources. */}
              <ul data-testid="output-sources" className="list-disc pl-5 text-sm">
                {citations.map((citation) => (
                  <li key={citation.source_id} className="mt-1 break-words">
                    {citation.title}
                  </li>
                ))}
              </ul>
              {citations.length === 0 && (
                <p className="mt-1 text-sm text-neutral-500">No sources were used.</p>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
