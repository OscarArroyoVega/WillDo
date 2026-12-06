import { useState } from 'react';
import { ErrorMessage, inputClass, primaryButtonClass, secondaryButtonClass } from './ui.jsx';

// The form for a text source. With `upload`, the text is read from a .txt or
// .md file; without it, the text is pasted.
// The file is read here in the browser; only its text is sent to the backend.
// `onSave({ title, content, kind, file_name })` may throw an API error.
export default function AddSourceForm({ upload = false, onSave, onCancel }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [fileName, setFileName] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function handleFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    if (!/\.(txt|md)$/i.test(file.name)) {
      setError('Only .txt and .md files can be added.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setTitle(file.name);
      setContent(String(reader.result));
      setFileName(file.name);
      setError('');
    };
    reader.onerror = () => setError('That file could not be read.');
    reader.readAsText(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave({
        title,
        content,
        kind: fileName ? 'file' : 'text',
        file_name: fileName,
      });
    } catch (err) {
      // For example: "This job already has the maximum of 10 sources."
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      data-testid="add-source-form"
      className="space-y-3"
    >
      {upload && (
        <label className="field">
          Choose a .txt or .md file
          <input
            type="file"
            accept=".txt,.md"
            data-testid="source-file-input"
            onChange={handleFile}
          />
        </label>
      )}
      <label className="field">
        Title
        <input
          type="text"
          name="title"
          required
          maxLength={200}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={inputClass}
        />
      </label>
      <label className="field">
        Text
        <textarea
          name="content"
          required
          rows={7}
          placeholder="Paste the text of your source here"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          className={`${inputClass} resize-y`}
        />
      </label>
      <ErrorMessage message={error} testId="source-error" />
      <div className="flex flex-wrap gap-2">
        <button type="submit" data-testid="save-source" disabled={saving} className={primaryButtonClass}>
          Approve source
        </button>
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>
          Cancel
        </button>
      </div>
    </form>
  );
}
