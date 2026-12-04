import { useState } from 'react';
import AddSourceForm from './AddSourceForm.jsx';
import { ErrorMessage, inputClass, primaryButtonClass, secondaryButtonClass } from './ui.jsx';

export default function ConnectionForm({ catalog, project, onConnect, onSave, onCancel }) {
  const [choice, setChoice] = useState('text');
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const entry = catalog.find((e) => 'connection:' + e.id === choice);
  const local = choice === 'folder';
  const folder = files[0]?.webkitRelativePath.split('/')[0];
  async function approve(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (local && (files.length > 100 || files.reduce((n, f) => n + f.size + 2, 0) > 240000))
        throw Error('Choose a smaller folder (100 files and 240 KB maximum).');
      const body = local
        ? {
            title: folder,
            files: await Promise.all(
              files.map(async (file) => ({
                locator: file.webkitRelativePath,
                text: await file.text(),
              })),
            ),
          }
        : { connector_id: entry.id };
      await onConnect({ ...body, approved: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-3">
      <label className="field">
        Source type
        <select
          className={inputClass}
          value={choice}
          disabled={busy}
          onChange={(e) => {
            setChoice(e.target.value);
            setError('');
          }}
        >
          <option value="text">Text or document</option>
          <option value="folder">Folder on this device</option>
          {catalog.map((e) => (
            <option key={e.id} value={'connection:' + e.id}>
              {e.title} · {e.kind}
            </option>
          ))}
        </select>
      </label>
      {choice === 'text' ? (
        <AddSourceForm onSave={onSave} onCancel={onCancel} />
      ) : (
        <form className="space-y-3" onSubmit={approve}>
          {local && (
            <label className="field">
              Choose a folder (.txt, .md, .csv)
              <input
                type="file"
                webkitdirectory=""
                multiple
                disabled={busy}
                onChange={(e) => {
                  const selected = [...e.target.files].filter(
                    (f) =>
                      /\.(md|txt|csv)$/i.test(f.name) &&
                      !f.webkitRelativePath.split('/').some((part) => part.startsWith('.')),
                  );
                  setFiles(selected);
                  setError(selected.length ? '' : 'This folder contains no supported documents.');
                }}
              />
            </label>
          )}
          {(entry || folder) && (
            <div className="approval">
              <strong>{entry?.title || folder}</strong>
              <p>{entry?.scope || `${files.length} documents`}</p>
              <p>
                Save a read-only snapshot in <b>{project}</b>. Relevant passages are sent to
                OpenRouter when you ask or generate an output.
              </p>
            </div>
          )}
          <ErrorMessage message={error} />
          <div className="flex flex-wrap gap-2">
            <button className={primaryButtonClass} disabled={busy || (!entry && !folder)}>
              {busy ? 'Importing…' : 'Approve connection'}
            </button>
            <button
              type="button"
              className={secondaryButtonClass}
              disabled={busy}
              onClick={onCancel}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
