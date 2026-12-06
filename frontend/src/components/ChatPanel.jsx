import { useEffect, useRef, useState } from 'react';
import ChatSettings from './ChatSettings.jsx';
import Markdown from './Markdown.jsx';
import { SendIcon, SettingsIcon } from './icons.jsx';
import { ErrorMessage, inputClass, primaryButtonClass, secondaryButtonClass } from './ui.jsx';

// Middle column: the running conversation and, at the bottom, the chat bar:
// Settings, Clear, the question box and Send.
// `onSend(question)` returns true when the answer arrived, false on an error.
// `settings` holds the chat menus from the server (see ChatSettings.jsx).
// `onSetting(changes)` and `onClear()` may throw.
export default function ChatPanel({
  messages,
  hasSources,
  sending,
  pendingQuestion,
  error,
  shownId,
  onSend,
  onSelect,
  onReference,
  settings,
  onSetting,
  onClear,
}) {
  const [text, setText] = useState('');
  // What is open above the bar: null, 'settings' or 'clear'.
  const [panel, setPanel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [panelError, setPanelError] = useState('');
  const listRef = useRef(null);

  // Keep the newest message in view.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, sending]);

  async function handleSubmit(event) {
    event.preventDefault();
    const question = text.trim();
    if (!question || !hasSources || sending) return;
    setText('');
    const ok = await onSend(question);
    if (!ok) setText(question); // give the question back so it is not lost
  }

  function toggle(name) {
    setPanelError('');
    setPanel((current) => (current === name ? null : name));
  }

  // A setting is saved as soon as it is picked. On an error the menu goes
  // back to the saved value and the reason is shown.
  async function change(changes) {
    setBusy(true);
    setPanelError('');
    try {
      await onSetting(changes);
    } catch (err) {
      setPanelError(err.message);
    }
    setBusy(false);
  }

  async function clear() {
    setBusy(true);
    setPanelError('');
    try {
      await onClear();
      setPanel(null);
    } catch (err) {
      setPanelError(err.message);
    }
    setBusy(false);
  }

  return (
    <section data-testid="chat-panel" aria-label="Chat" className="column column-chat">
      {/* No title row and no welcome text: the column is the conversation. */}
      <div ref={listRef} className="chat-list">
        <div className="chat-turns">
          {messages.map((message) =>
            message.role === 'user' ? (
              <div key={message.id} data-testid="chat-message-user" className="chat-user">
                {message.content}
              </div>
            ) : (
              // Clicking anywhere on an answer picks it for the outputs.
              // The small button inside does the same for keyboard users
              // (its click bubbles up to this handler).
              <div
                key={message.id}
                data-testid="chat-message-assistant"
                data-shown={message.id === shownId ? 'true' : 'false'}
                onClick={() => onSelect(message)}
                className="chat-answer"
              >
                <Markdown
                  text={message.content}
                  citations={message.citations}
                  onReference={onReference}
                  compact
                />
                <div className="chat-answer-foot">
                  <span>WillDo</span>
                  {message.id === shownId ? (
                    <span>Selected for outputs</span>
                  ) : (
                    <button type="button">Use for outputs</button>
                  )}
                </div>
              </div>
            ),
          )}

          {sending && pendingQuestion && (
            <div data-testid="chat-message-user" className="chat-user">
              {pendingQuestion}
            </div>
          )}

          {sending && (
            <p data-testid="chat-thinking" role="status">
              Thinking…
            </p>
          )}
        </div>
      </div>

      <div className="chat-composer">
        {panel === 'settings' && settings && (
          <ChatSettings
            settings={settings}
            busy={busy}
            error={panelError}
            onChange={change}
            onClose={() => setPanel(null)}
          />
        )}

        {panel === 'clear' && (
          <div className="chat-panel-box" id="chat-clear" data-testid="chat-clear-confirm">
            <p>
              Clear this conversation? The chat starts empty and the model no longer sees the
              earlier questions and answers. Sources and saved outputs stay.
            </p>
            <ErrorMessage message={panelError} testId="chat-clear-error" />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={primaryButtonClass}
                disabled={busy}
                data-testid="chat-clear-confirm-button"
                onClick={clear}
              >
                {busy ? 'Clearing…' : 'Clear conversation'}
              </button>
              <button
                type="button"
                className={secondaryButtonClass}
                disabled={busy}
                onClick={() => setPanel(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {!hasSources && <p data-testid="chat-needs-source">Add a source before you start chatting.</p>}
        <ErrorMessage message={error} testId="chat-error" />
        <form onSubmit={handleSubmit} className="chat-bar">
          <button
            type="button"
            data-testid="chat-settings-button"
            aria-label="Chat settings"
            title="Chat settings"
            aria-expanded={panel === 'settings'}
            aria-controls="chat-settings"
            disabled={!settings}
            onClick={() => toggle('settings')}
            className="btn btn-icon"
          >
            <SettingsIcon />
          </button>
          <button
            type="button"
            data-testid="chat-clear-button"
            title="Clear the conversation"
            aria-expanded={panel === 'clear'}
            aria-controls="chat-clear"
            disabled={messages.length === 0 || sending}
            onClick={() => toggle('clear')}
            className="btn"
          >
            Clear
          </button>
          {/* A single-line input on purpose. The add-source form also has a
              field named "content", and that one is the only text area. */}
          <input
            type="text"
            name="content"
            data-testid="chat-input"
            aria-label="Your question"
            autoComplete="off"
            required
            placeholder="Ask a question about your sources"
            value={text}
            onChange={(event) => setText(event.target.value)}
            className={inputClass}
          />
          <button
            type="submit"
            data-testid="send-button"
            aria-label="Send"
            title="Send"
            disabled={!hasSources || sending}
            className="btn btn-primary btn-icon"
          >
            <SendIcon />
          </button>
        </form>
      </div>
    </section>
  );
}
