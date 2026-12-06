import { useState } from 'react';
import ConnectionForm from './ConnectionForm.jsx';
import { ErrorMessage } from './ui.jsx';

// Left column: "Add a source" first, then the project's sources, oldest first.
// `onOpenText(source)` opens a window with the source's full text. It may throw.
export default function SourcesPanel({
  catalog,
  project,
  onConnect,
  sources,
  onAdd,
  onRemove,
  onOpenText,
}) {
  const [removingId, setRemovingId] = useState(null);
  const [openingId, setOpeningId] = useState(null);
  const [error, setError] = useState('');

  async function handleRemove(source) {
    setError('');
    setRemovingId(source.id);
    try {
      await onRemove(source);
    } catch (err) {
      setError(err.message);
    }
    setRemovingId(null);
  }

  async function handleOpen(source) {
    setError('');
    setOpeningId(source.id);
    try {
      await onOpenText(source);
    } catch (err) {
      setError(err.message);
    }
    setOpeningId(null);
  }

  return (
    <section data-testid="sources-panel" aria-label="Sources" className="column column-sources">
      <div className="column-title">
        <h2>Sources</h2>
        <span className="column-count" data-testid="source-count">
          {sources.length} of 10
        </span>
      </div>

      <div className="column-body">
        <div className="add-source">
          <span className="overline" id="add-source-label">
            Add a source
          </span>
          <ConnectionForm catalog={catalog} project={project} onConnect={onConnect} onSave={onAdd} />
        </div>

        {error && (
          <div className="source-note">
            <ErrorMessage message={error} />
          </div>
        )}

        {sources.length === 0 && (
          <p className="source-note">
            Add documents or connect a database to start working with this project.
          </p>
        )}

        {sources.length > 0 && (
          <ol>
            {sources.map((source) => {
              const video = source.kind === 'youtube';
              return (
                <li key={source.id} data-testid="source-item" className="source-item">
                  <div className="source-head">
                    <span className="source-kind">{source.kind}</span>
                    <button
                      type="button"
                      data-testid="remove-source-button"
                      disabled={removingId === source.id}
                      onClick={() => handleRemove(source)}
                      className="text-link shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                  <div data-testid="source-title" className="source-title">
                    {source.title}
                  </div>
                  <div className="source-actions">
                    {source.url && (
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noreferrer"
                        data-testid="source-link"
                        className="text-link"
                      >
                        Open video
                      </a>
                    )}
                    <button
                      type="button"
                      data-testid="source-text-button"
                      aria-haspopup="dialog"
                      disabled={openingId === source.id}
                      onClick={() => handleOpen(source)}
                      className="text-link"
                    >
                      {openingId === source.id ? 'Opening…' : video ? 'Transcript' : 'Show text'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
