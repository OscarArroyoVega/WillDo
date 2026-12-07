import { useEffect, useRef, useState } from 'react';
import Creator from './Creator.jsx';
import OutputDialog from './OutputDialog.jsx';
import { OutputIcon, PlusIcon } from './icons.jsx';
import { ErrorMessage } from './ui.jsx';

// Right column: the output types and the saved outputs. An output opens in
// its own window (OutputDialog), not in the column.
//
// A type is of one of two kinds. One is built from the project's sources and
// needs no chat. The other is built from the selected chat answer (`message`).
// A type whose kind is unknown needs a chat answer.
const fromSources = (type) => type.needs_chat === false;

export default function OutputPanel({
  api,
  projectId,
  hasSources,
  message,
  types,
  setTypes,
  outputs,
  setOutputs,
  onReference,
  sourceTextOpen,
}) {
  const [creator, setCreator] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [active, setActive] = useState(null);
  // A new output that has not opened yet. See the effect below.
  const [waiting, setWaiting] = useState(null);
  const output = outputs.find((item) => item.id === active);
  // The row of each saved output, to put focus back on when its window closes.
  const rows = useRef(new Map());

  // A new output opens as soon as it is ready, and takes the place of a saved
  // output the user has open meanwhile: the one that finishes wins. It waits
  // only for the source text window to close. If it opened over that window,
  // it would cover what the user is reading, and the source text window would
  // then stay underneath when a reference number in the output is picked.
  useEffect(() => {
    if (!waiting || sourceTextOpen) return;
    setActive(waiting);
    setWaiting(null);
  }, [waiting, sourceTextOpen]);

  async function generate(type) {
    setBusy(type.id);
    setError('');
    try {
      const result = await api.generate(
        projectId,
        type.id,
        fromSources(type) ? undefined : message.id,
      );
      setOutputs((list) => [result, ...list]);
      setWaiting(result.id);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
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
              disabled={!!busy || !hasSources || (!fromSources(type) && !message)}
              onClick={() => generate(type)}
            >
              <span className="tile-top">
                <OutputIcon kind={type.id} />
                <span className="tile-kind">{fromSources(type) ? 'Sources' : 'Chat'}</span>
              </span>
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
            : !hasSources
              ? 'Add a source to unlock outputs.'
              : !message
                ? 'Sources types are ready. Chat types need a chat answer.'
                : 'Sources types read every source. Chat types use the selected answer.'}
        </p>
        <ErrorMessage message={error} />
        {outputs.length > 0 && (
          <div className="saved">
            <h3>Saved outputs</h3>
            {outputs.map((item) => (
              <button
                className="saved-row"
                key={item.id}
                ref={(node) => {
                  if (node) rows.current.set(item.id, node);
                  else rows.current.delete(item.id);
                }}
                aria-haspopup="dialog"
                onClick={() => setActive(item.id)}
              >
                {item.title}
                <small>{new Date(item.created_at).toLocaleDateString()}</small>
              </button>
            ))}
          </div>
        )}
        {output && (
          <OutputDialog
            key={output.id}
            output={output}
            onReference={onReference}
            onClose={() => {
              // The browser returns focus to the row that opened the window.
              // A window that opened by itself (a new output, or one that
              // took another's place) has no such row, so focus goes to the
              // row of the output that was shown.
              rows.current.get(output.id)?.focus();
              setActive(null);
            }}
          />
        )}
      </div>
    </section>
  );
}
