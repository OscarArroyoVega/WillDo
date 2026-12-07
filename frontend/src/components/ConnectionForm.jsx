import { useEffect, useRef, useState } from 'react';
import AddSourceForm from './AddSourceForm.jsx';
import SourceTypePicker from './SourceTypePicker.jsx';
import YouTubeForm from './YouTubeForm.jsx';
import { ErrorMessage, primaryButtonClass, secondaryButtonClass } from './ui.jsx';

// "Add a source": the source types are always shown. Picking one opens the
// form for that type underneath. Nothing is imported until the user approves.
export default function ConnectionForm({ catalog, project, onConnect, onSave }) {
  // The picked source type, or null while only the types are shown.
  const [choice, setChoice] = useState(null);
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const entry = catalog.find((e) => 'connection:' + e.id === choice);
  const local = choice === 'folder';
  const folder = files[0]?.webkitRelativePath.split('/')[0];

  // Bring the form that just opened into view. It sits below the types.
  const box = useRef(null);
  useEffect(() => {
    if (choice) box.current.scrollIntoView({ block: 'nearest' });
  }, [choice]);

  function close() {
    setChoice(null);
    setFiles([]);
    setError('');
  }

  // The form closes once the source is saved. On an error it stays open,
  // with what the user typed.
  async function connect(body) {
    await onConnect(body);
    close();
  }
  async function save(source) {
    await onSave(source);
    close();
  }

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
      await connect({ ...body, approved: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-3" ref={box}>
      <SourceTypePicker
        catalog={catalog}
        value={choice}
        disabled={busy}
        onChange={(next) => {
          // Picking the open type again closes it.
          setChoice(next === choice ? null : next);
          setFiles([]);
          setError('');
        }}
      />
      {choice === null ? null : choice === 'text' || choice === 'file' ? (
        <AddSourceForm key={choice} upload={choice === 'file'} onSave={save} onCancel={close} />
      ) : choice === 'youtube' ? (
        <YouTubeForm project={project} onConnect={connect} onCancel={close} />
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
                Save a read-only snapshot in <b>{project}</b>. Its text is sent to the AI model:
                the relevant passages when you ask a question, and up to the whole text when you
                generate an output from the sources. Chat answers use Anthropic's Claude or the
                model picked in the chat settings. Outputs use Anthropic's Claude.
              </p>
            </div>
          )}
          <ErrorMessage message={error} />
          <div className="flex flex-wrap gap-2">
            <button className={primaryButtonClass} disabled={busy || (!entry && !folder)}>
              {busy ? 'Importing…' : 'Approve connection'}
            </button>
            <button type="button" className={secondaryButtonClass} disabled={busy} onClick={close}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
