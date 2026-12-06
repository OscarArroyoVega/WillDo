import { useState } from 'react';
import Markdown from './Markdown.jsx';
import Creator from './Creator.jsx';
import SlideDeck from './SlideDeck.jsx';
import { copyText, downloadFile } from './download.js';
import { OutputIcon, PlusIcon } from './icons.jsx';
import { ErrorMessage, secondaryButtonClass } from './ui.jsx';

// Right column: the output types, the saved outputs, and the open output.
export default function OutputPanel({
  api,
  projectId,
  message,
  types,
  setTypes,
  outputs,
  setOutputs,
  onReference,
}) {
  const [creator, setCreator] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [active, setActive] = useState(null);
  const [copied, setCopied] = useState(false);
  const output = outputs.find((item) => item.id === active);
  async function generate(type) {
    setBusy(type.id);
    setError('');
    setCopied(false);
    try {
      const result = await api.generate(projectId, type.id, message.id);
      setOutputs((list) => [result, ...list]);
      setActive(result.id);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  }
  async function download() {
    setError('');
    try {
      if (output.title === 'Presentation') {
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

  function exportedText() {
    return (
      output.content +
      '\n\n## Sources\n\n' +
      output.citations
        .map((ref) => `[${ref.number}] ${ref.title} · ${ref.locator}\n> ${ref.excerpt}`)
        .join('\n\n')
    );
  }
  return (
    <section className="column column-outputs" data-testid="output-box" aria-label="Outputs">
      <div className="column-title">
        <h2>Outputs</h2>
      </div>
      <div className="column-body output-body">
        <div className="tile-grid">
          {types.map((type) => (
            <button
              key={type.id}
              className="tile"
              disabled={!message || !!busy}
              onClick={() => generate(type)}
            >
              <OutputIcon kind={type.id} />
              <span>{type.title}</span>
            </button>
          ))}
          <button className="tile tile-add" onClick={() => setCreator(true)}>
            <PlusIcon size={22} stroke={1.5} />
            <span>New output</span>
          </button>
        </div>
        {creator && (
          <Creator
            api={api}
            projectId={projectId}
            onCancel={() => setCreator(false)}
            onSaved={(type) => {
              setTypes((list) => [...list, type]);
              setCreator(false);
            }}
          />
        )}
        <p className="hint" role="status">
          {busy
            ? 'Generating output…'
            : !message
              ? 'Ask a question to unlock output types.'
              : 'Choose a type to use the selected answer.'}
        </p>
        <ErrorMessage message={error} />
        {outputs.length > 0 && (
          <div className="saved">
            <h3>Saved outputs</h3>
            {outputs.map((item) => (
              <button
                className="saved-row"
                key={item.id}
                aria-expanded={item.id === active}
                onClick={() => {
                  setActive(item.id === active ? null : item.id);
                  setCopied(false);
                }}
              >
                {item.title}
                <small>{new Date(item.created_at).toLocaleDateString()}</small>
              </button>
            ))}
          </div>
        )}
        {output && (
          <article className="artifact">
            <p className="overline" data-testid="artifact-kind">
              {output.title}
            </p>
            {output.title === 'Presentation' ? (
              <SlideDeck output={output} onReference={onReference} />
            ) : (
              <Markdown
                text={output.content}
                citations={output.citations}
                onReference={onReference}
              />
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                className={secondaryButtonClass}
                onClick={async () => {
                  if (await copyText(exportedText())) setCopied(true);
                  else setError('Copy failed. Download the file instead.');
                }}
              >
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button className={secondaryButtonClass} onClick={download}>
                {output.title === 'Presentation' ? 'Download slides' : 'Download'}
              </button>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
