import { useState } from 'react';
import {
  ErrorMessage,
  dangerButtonClass,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from './ui.jsx';

// The job title as the page heading, with Rename and Delete project.
// `mode` is 'rename', 'delete', or null. The page owns it so that only one
// form with a `title` input is ever open in the workspace at a time.
export default function JobHeader({ job, mode, onModeChange, onRename, onDelete }) {
  const [title, setTitle] = useState(job.title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function open(nextMode) {
    setTitle(job.title);
    setError('');
    onModeChange(nextMode);
  }

  async function handleRename(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onRename(title);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  async function handleDelete() {
    setError('');
    setBusy(true);
    try {
      await onDelete();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div>
      {mode === 'rename' ? (
        <form onSubmit={handleRename} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            name="title"
            aria-label="Project name"
            required
            autoFocus
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className={`${inputClass} max-w-xl flex-1 text-lg font-semibold`}
          />
          <button
            type="submit"
            data-testid="save-job-title"
            disabled={busy}
            className={primaryButtonClass}
          >
            Save
          </button>
          <button type="button" onClick={() => onModeChange(null)} className={secondaryButtonClass}>
            Cancel
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <h1
            data-testid="job-title"
            className="min-w-0 break-words text-2xl font-semibold tracking-tight"
          >
            {job.title}
          </h1>
          <button
            type="button"
            data-testid="rename-job-button"
            onClick={() => open('rename')}
            className={secondaryButtonClass}
          >
            Rename
          </button>
          <button
            type="button"
            data-testid="delete-job-button"
            onClick={() => open('delete')}
            className={`${secondaryButtonClass} text-red-600`}
          >
            Delete project
          </button>
        </div>
      )}

      {mode === 'delete' && (
        <div
          data-testid="delete-job-confirm"
          className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm"
        >
          <span>Delete this project, its sources, chat, types, and outputs? This cannot be undone.</span>
          <button
            type="button"
            data-testid="confirm-delete-job"
            disabled={busy}
            onClick={handleDelete}
            className={dangerButtonClass}
          >
            Yes, delete
          </button>
          <button type="button" onClick={() => onModeChange(null)} className={secondaryButtonClass}>
            Cancel
          </button>
        </div>
      )}

      {error && (
        <div className="mt-2">
          <ErrorMessage message={error} />
        </div>
      )}
    </div>
  );
}
