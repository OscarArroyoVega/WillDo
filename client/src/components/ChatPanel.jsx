import { useEffect, useRef, useState } from 'react';
import Markdown from './Markdown.jsx';
import { ErrorMessage, inputClass, primaryButtonClass } from './ui.jsx';
import { styleLabel } from './outputStyles.js';

// Middle panel: the running conversation and the question box.
// `onSend(question)` returns true when the answer arrived, false on an error.
export default function ChatPanel({
  messages,
  hasSources,
  sending,
  pendingQuestion,
  error,
  shownId,
  onSend,
  onSelect,
}) {
  const [text, setText] = useState('');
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

  const isEmpty = messages.length === 0 && !sending;

  return (
    <section
      data-testid="chat-panel"
      className="flex min-h-0 flex-col rounded-xl border border-neutral-200 bg-white"
    >
      <div className="shrink-0 border-b border-neutral-200 px-4 py-3">
        <h2 className="text-sm font-semibold">Chat</h2>
      </div>

      <div
        ref={listRef}
        className="max-h-[60vh] min-h-40 flex-1 space-y-3 overflow-y-auto p-4 lg:max-h-none lg:min-h-0"
      >
        {isEmpty && hasSources && (
          <p className="text-sm text-neutral-500">
            Ask a question about your sources. Answers come only from the material in this job.
          </p>
        )}

        {messages.map((message) =>
          message.role === 'user' ? (
            <div key={message.id} className="flex justify-end">
              <div
                data-testid="chat-message-user"
                className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-2 text-sm text-white"
              >
                {message.content}
              </div>
            </div>
          ) : (
            // Clicking anywhere on an answer shows it in the output box.
            // The small button inside does the same for keyboard users
            // (its click bubbles up to this handler).
            <div
              key={message.id}
              data-testid="chat-message-assistant"
              data-shown={message.id === shownId ? 'true' : 'false'}
              onClick={() => onSelect(message)}
              className={
                'max-w-[92%] cursor-pointer rounded-2xl rounded-bl-sm border px-4 py-3 ' +
                (message.id === shownId
                  ? 'border-indigo-400 bg-indigo-50'
                  : 'border-neutral-200 bg-neutral-50 hover:border-indigo-300')
              }
            >
              <Markdown text={message.content} compact />
              <div className="mt-2 flex items-center justify-between gap-3 text-xs text-neutral-500">
                <span>{styleLabel(message.output_style)}</span>
                {message.id === shownId ? (
                  <span className="font-medium text-indigo-600">Shown in output</span>
                ) : (
                  <button type="button" className="font-medium text-indigo-600 hover:underline">
                    Show in output
                  </button>
                )}
              </div>
            </div>
          )
        )}

        {sending && pendingQuestion && (
          <div className="flex justify-end">
            <div
              data-testid="chat-message-user"
              className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-indigo-600 px-4 py-2 text-sm text-white"
            >
              {pendingQuestion}
            </div>
          </div>
        )}

        {sending && (
          <p data-testid="chat-thinking" role="status" className="text-sm text-neutral-500">
            Thinking…
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="shrink-0 space-y-2 border-t border-neutral-200 p-3">
        {!hasSources && (
          <p data-testid="chat-needs-source" className="text-sm text-amber-700">
            Add a source before you start chatting.
          </p>
        )}
        <ErrorMessage message={error} testId="chat-error" />
        <div className="flex items-center gap-2">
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
            disabled={!hasSources || sending}
            className={`${primaryButtonClass} px-4 py-2`}
          >
            Send
          </button>
        </div>
      </form>
    </section>
  );
}
