import { useState } from 'react';
import { ErrorMessage, inputClass, primaryButtonClass, secondaryButtonClass } from './ui.jsx';
export default function Creator({ api, projectId, onSaved, onCancel }) {
  const [brief, setBrief] = useState('');
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      // A draft with no kind needs a chat answer, the same rule as the server.
      if (draft)
        onSaved(
          await api.saveType(projectId, { ...draft, needs_chat: draft.needs_chat !== false }),
        );
      else setDraft(await api.draftType(projectId, brief));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="creator space-y-3" onSubmit={submit}>
      <h3>Output type creator</h3>
      {draft ? (
        <>
          <label className="field">
            Type name
            <input
              className={inputClass}
              required
              maxLength={80}
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </label>
          <label className="field">
            Format instructions
            <textarea
              className={inputClass}
              rows={5}
              required
              maxLength={2000}
              value={draft.instructions}
              onChange={(e) => setDraft({ ...draft, instructions: e.target.value })}
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={draft.needs_chat !== false}
              onChange={(e) => setDraft({ ...draft, needs_chat: e.target.checked })}
            />
            <span>
              Needs a chat answer
              <small>
                Off: built from every source in the project. On: built from the chat answer you
                select.
              </small>
            </span>
          </label>
          <button type="button" className="quiet" disabled={busy} onClick={() => setDraft(null)}>
            Revise brief
          </button>
        </>
      ) : (
        <label className="field">
          What should this output look like?
          <textarea
            autoFocus
            className={inputClass}
            rows={3}
            required
            maxLength={2000}
            placeholder="A board memo with a decision, evidence and open questions"
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
          />
        </label>
      )}
      <ErrorMessage message={error} />
      <div className="flex gap-2">
        <button className={primaryButtonClass} disabled={busy}>
          {busy ? 'Working…' : draft ? 'Save type' : 'Draft type'}
        </button>
        <button type="button" disabled={busy} className={secondaryButtonClass} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
