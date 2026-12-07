import { useState } from 'react';
import { ErrorMessage, inputClass, primaryButtonClass, secondaryButtonClass } from './ui.jsx';

// Adds a YouTube video as a source. The user gives the link and the server
// fetches the transcript. If YouTube will not provide it, the user can paste
// the transcript instead. Only the transcript text is saved, with its
// timestamps, so each reference can point to a moment in the video.
// `onConnect(body)` may throw an API error.
export default function YouTubeForm({ project, onConnect, onCancel }) {
  const [url, setUrl] = useState('');
  const [transcript, setTranscript] = useState('');
  const [pasting, setPasting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function approve(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const youtube = pasting && transcript.trim() ? { url, transcript } : { url };
      await onConnect({ approved: true, youtube });
    } catch (err) {
      // The link stays in the form. Pasting is offered as the way forward.
      setError(err.message);
      setPasting(true);
      setBusy(false);
    }
  }

  return (
    <form className="space-y-3" onSubmit={approve} data-testid="youtube-form">
      <label className="field">
        YouTube link
        <input
          type="text"
          name="youtube_url"
          inputMode="url"
          required
          placeholder="https://www.youtube.com/watch?v=…"
          data-testid="youtube-url-input"
          value={url}
          disabled={busy}
          onChange={(event) => setUrl(event.target.value)}
          className={inputClass}
        />
      </label>
      {pasting ? (
        <>
          <label className="field">
            Transcript (optional)
            <textarea
              name="transcript"
              rows={7}
              placeholder={'0:00\nPaste the transcript here…'}
              data-testid="youtube-transcript-input"
              value={transcript}
              disabled={busy}
              onChange={(event) => setTranscript(event.target.value)}
              className={`${inputClass} resize-y`}
            />
          </label>
          <p className="hint">
            On YouTube, open the video&apos;s description and choose <b>Show transcript</b>. Copy
            it and paste it here, timestamps included. Leave this empty to fetch it automatically.
          </p>
        </>
      ) : (
        <p className="hint">
          The transcript is fetched from YouTube. This works for public videos that have captions.{' '}
          <button
            type="button"
            className="underline"
            data-testid="youtube-paste-toggle"
            disabled={busy}
            onClick={() => setPasting(true)}
          >
            Paste a transcript instead
          </button>
        </p>
      )}
      <div className="approval">
        <strong>Video transcript</strong>
        <p>
          Save a read-only snapshot in <b>{project}</b>. Only the transcript text is saved, not the
          video. The transcript is sent to the AI model: the relevant passages when you ask a
          question, and up to the whole text when you generate an output from the sources. Chat
          answers use Anthropic's Claude or the model picked in the chat settings. Outputs use
          Anthropic's Claude.
        </p>
      </div>
      <ErrorMessage message={error} testId="youtube-error" />
      <div className="flex flex-wrap gap-2">
        <button className={primaryButtonClass} disabled={busy} data-testid="save-youtube">
          {busy ? 'Fetching transcript…' : 'Approve source'}
        </button>
        <button type="button" className={secondaryButtonClass} disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
