import { useState } from 'react';
import { ErrorMessage, inputClass, primaryButtonClass, secondaryButtonClass } from './ui.jsx';

// The "Add source" form. Text can be pasted, or read from a .txt or .md file.
// The file is read here in the browser; only its text is sent to the backend.
// `onSave({ title, content, kind, file_name })` may throw an API error.
export default function AddSourceForm({ onSave, onCancel }) {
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
      className="space-y-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3"
    >
      <label className="block text-xs font-medium text-neutral-600">
        Upload a .txt or .md file (optional)
        <input
          type="file"
          accept=".txt,.md"
          data-testid="source-file-input"
          onChange={handleFile}
          className="mt-1 block w-full text-xs text-neutral-600 file:mr-2 file:rounded-md file:border file:border-neutral-300 file:bg-white file:px-2 file:py-1 file:text-xs file:font-medium"
        />
      </label>
      <label className="block text-xs font-medium text-neutral-600">
        Title
        <input
          type="text"
          name="title"
          required
          maxLength={200}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={`${inputClass} mt-1`}
        />
      </label>
      <label className="block text-xs font-medium text-neutral-600">
        Text
        <textarea
          name="content"
          required
          rows={7}
          placeholder="Paste the text of your source here"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          className={`${inputClass} mt-1 resize-y`}
        />
      </label>
      <ErrorMessage message={error} testId="source-error" />
      <div className="flex gap-2">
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
