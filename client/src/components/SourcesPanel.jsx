import { useState } from 'react';
import ConnectionForm from './ConnectionForm.jsx';
import { ErrorMessage, countLabel, primaryButtonClass } from './ui.jsx';

// Left panel: the job's sources, oldest first, plus the Add source form.
export default function SourcesPanel({ catalog, project, onConnect, sources, formOpen, onOpenForm, onCloseForm, onAdd, onRemove }) {
  const [removingId, setRemovingId] = useState(null);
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

  return (
    <section
      data-testid="sources-panel"
      className="flex min-h-0 flex-col rounded-xl border border-neutral-200 bg-white"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-200 px-4 py-3">
        <h2 className="text-sm font-semibold">
          Sources <span className="font-normal text-neutral-500">({sources.length} of 10)</span>
        </h2>
        <button
          type="button"
          data-testid="add-source-button"
          onClick={onOpenForm}
          className={primaryButtonClass}
        >
          Add source
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {formOpen && <ConnectionForm catalog={catalog} project={project} onConnect={onConnect} onSave={onAdd} onCancel={onCloseForm} />}

        <ErrorMessage message={error} />

        {sources.length === 0 && !formOpen && (
          <p className="px-1 py-2 text-sm text-neutral-500">
            Add documents or connect a database to start working with this project.
          </p>
        )}

        {sources.length > 0 && (
          <ol className="space-y-2">
            {sources.map((source) => (
              <li
                key={source.id}
                data-testid="source-item"
                className="rounded-lg border border-neutral-200 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="break-words text-sm font-medium">
                      <small className="source-kind">{source.kind}</small>
                      <span data-testid="source-title">{source.title}</span>
                    </div>
                    <div data-testid="source-size" className="mt-0.5 text-xs text-neutral-500">
                      {countLabel(source.char_count, 'character', 'characters')}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="remove-source-button"
                    disabled={removingId === source.id}
                    onClick={() => handleRemove(source)}
                    className="shrink-0 text-xs font-medium text-red-600 hover:underline disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
                {source.preview && (
                  <p className="mt-2 line-clamp-3 break-words text-xs text-neutral-500">
                    {source.preview}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
