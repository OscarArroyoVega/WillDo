import { useState } from 'react';
import { ErrorMessage, inputClass, primaryButtonClass, secondaryButtonClass } from './ui.jsx';

// The "New project" form. `onSave(title)` creates the job and may throw an API error.
export default function NewJobForm({ onSave, onCancel }) {
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave(title);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      data-testid="new-job-form"
      className="rounded-xl border border-neutral-200 bg-white p-5"
    >
      <label className="block text-sm font-medium">
        Project name
        <input
          type="text"
          name="title"
          required
          autoFocus
          maxLength={200}
          placeholder="For example: Riverside Council cleaning tender"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={`${inputClass} mt-1`}
        />
      </label>
      <div className="mt-3">
        <ErrorMessage message={error} />
      </div>
      <div className="mt-3 flex gap-2">
        <button type="submit" data-testid="save-job" disabled={saving} className={primaryButtonClass}>
          Save
        </button>
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>
          Cancel
        </button>
      </div>
    </form>
  );
}
