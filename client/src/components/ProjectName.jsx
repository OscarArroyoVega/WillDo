import { useRef, useState } from 'react';

// The project's name in the top bar. Double-click it to rename the project.
// Keyboard users can focus the name and press Enter or F2.
// While editing: Enter or clicking away saves, Escape cancels.
// `onRename(title)` may throw an API error.
export default function ProjectName({ title, onRename }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // True while a save is running or after Escape, so that the "clicked away"
  // event that follows does not save a second time or undo the cancel.
  const settled = useRef(false);

  function startEditing() {
    settled.current = false;
    setDraft(title);
    setError('');
    setEditing(true);
  }

  function cancel() {
    settled.current = true;
    setEditing(false);
  }

  async function save() {
    if (settled.current) return;
    const next = draft.trim();
    if (!next || next === title) {
      cancel();
      return;
    }
    settled.current = true;
    setBusy(true);
    setError('');
    try {
      await onRename(next);
      setEditing(false);
    } catch (err) {
      // The typed name stays in the box so the user can retry.
      setError(err.message);
      settled.current = false;
    }
    setBusy(false);
  }

  if (!editing) {
    return (
      <span
        data-testid="job-title"
        className="project-name"
        role="button"
        tabIndex={0}
        title="Double-click to rename"
        aria-label={`Project: ${title}. Double-click or press Enter to rename.`}
        onDoubleClick={startEditing}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === 'F2') startEditing();
        }}
      >
        {title}
      </span>
    );
  }

  return (
    <span className="flex min-w-0 items-center gap-2">
      <input
        type="text"
        name="title"
        aria-label="Project name"
        data-testid="job-title-input"
        className="project-name-input"
        autoFocus
        required
        maxLength={200}
        value={draft}
        disabled={busy}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter') save();
          if (event.key === 'Escape') cancel();
        }}
      />
      {error && (
        <span role="alert" data-testid="job-title-error" className="project-name-error">
          {error}
        </span>
      )}
    </span>
  );
}
