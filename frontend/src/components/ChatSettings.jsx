import { useState } from 'react';
import { ChevronIcon } from './icons.jsx';
import { ErrorMessage, inputClass, secondaryButtonClass } from './ui.jsx';

// The settings box above the chat bar. The settings sit one over the other:
// Model, then Chunking strategy, which opens into its own menu.
//
// `settings` comes from the server:
//   { models: [{ id, label, group }], model,
//     chunking: { methods: [{ id, label, note, params }], sizes, overlaps,
//                 sensitivities: [{ id, label }], passages,
//                 value: { method, size, overlap, sensitivity, passages } } }
// `params` names the settings a method has. Only the picked method shows its
// settings, right under it.
// A choice is saved as soon as it is made: `onChange(changes)`.
export default function ChatSettings({ settings, busy, error, onChange, onClose }) {
  const [open, setOpen] = useState(false);
  const { chunking } = settings;
  const { value } = chunking;
  const method = chunking.methods.find((item) => item.id === value.method);

  // The models, grouped by who provides them, in the order the server sent.
  const groups = [];
  for (const model of settings.models) {
    const last = groups.at(-1);
    if (last && last.name === model.group) last.models.push(model);
    else groups.push({ name: model.group, models: [model] });
  }

  const count = (number) => number.toLocaleString('en-GB');
  const has = (name) => method.params.includes(name);
  const sensitivity = chunking.sensitivities.find((item) => item.id === value.sensitivity);
  const summary = [
    method.label,
    has('size') && `${count(value.size)} characters`,
    has('overlap') && (value.overlap ? `${value.overlap}% overlap` : 'no overlap'),
    has('sensitivity') && `${sensitivity.id} sensitivity`,
    `${value.passages} chunks`,
  ]
    .filter(Boolean)
    .join(' · ');

  const setChunking = (changes) => onChange({ chunking: changes });

  // Only "Fixed size" cuts at exactly the size. For the others it is a limit.
  const exact = method.id === 'fixed';
  // One setting of the picked method, by name.
  const fields = {
    size: (
      <label className="field" key="size">
        {exact ? 'Chunk size' : 'Largest chunk'}
        <select
          data-testid="chat-chunk-size"
          className={inputClass}
          value={value.size}
          onChange={(event) => setChunking({ size: Number(event.target.value) })}
        >
          {chunking.sizes.map((size) => (
            <option key={size} value={size}>
              {exact ? '' : 'Up to '}
              {count(size)} characters
            </option>
          ))}
        </select>
      </label>
    ),
    overlap: (
      <label className="field" key="overlap">
        Overlap between neighbouring chunks
        <select
          data-testid="chat-chunk-overlap"
          className={inputClass}
          value={value.overlap}
          onChange={(event) => setChunking({ overlap: Number(event.target.value) })}
        >
          {chunking.overlaps.map((overlap) => (
            <option key={overlap} value={overlap}>
              {overlap ? `${overlap}% of the chunk` : 'None'}
            </option>
          ))}
        </select>
      </label>
    ),
    sensitivity: (
      <label className="field" key="sensitivity">
        Sensitivity to a change of topic
        <select
          data-testid="chat-chunk-sensitivity"
          className={inputClass}
          value={value.sensitivity}
          onChange={(event) => setChunking({ sensitivity: event.target.value })}
        >
          {chunking.sensitivities.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </label>
    ),
  };

  return (
    <div className="chat-panel-box" id="chat-settings" data-testid="chat-settings">
      <label className="field">
        Model
        <select
          data-testid="chat-model-select"
          className={inputClass}
          value={settings.model}
          disabled={busy}
          onChange={(event) => onChange({ model: event.target.value })}
        >
          {groups.map((group) => (
            <optgroup key={group.name} label={group.name}>
              {group.models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      <div className="field">
        <span id="chunking-label">Chunking strategy</span>
        <button
          type="button"
          data-testid="chat-chunking-toggle"
          aria-expanded={open}
          aria-controls="chunking-menu"
          aria-describedby="chunking-label"
          onClick={() => setOpen(!open)}
          className={`${inputClass} chunking-toggle`}
        >
          <span>{summary}</span>
          <ChevronIcon up={open} />
        </button>

        {open && (
          <div id="chunking-menu" className="chunking-menu" data-testid="chat-chunking-menu">
            <p className="chunking-intro">
              How your sources are cut into chunks before the search picks the ones to send to the
              model.
            </p>
            <fieldset disabled={busy}>
              <legend className="sr-only">Method</legend>
              {chunking.methods.map((item) => (
                <div key={item.id}>
                  <label className="chunking-method">
                    <input
                      type="radio"
                      name="chunking-method"
                      value={item.id}
                      checked={item.id === method.id}
                      onChange={() => setChunking({ method: item.id })}
                    />
                    <span>
                      <strong>{item.label}</strong>
                      {item.note}
                    </span>
                  </label>
                  {item.id === method.id && (
                    <div className="chunking-params" data-testid="chat-chunking-params">
                      {item.params.map((name) => fields[name])}
                    </div>
                  )}
                </div>
              ))}
            </fieldset>

            <label className="field chunking-count">
              Chunks sent to the model (any strategy)
              <select
                data-testid="chat-chunk-count"
                className={inputClass}
                value={value.passages}
                disabled={busy}
                onChange={(event) => setChunking({ passages: Number(event.target.value) })}
              >
                {chunking.passages.map((number) => (
                  <option key={number} value={number}>
                    The best {number}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>

      <ErrorMessage message={error} testId="chat-settings-error" />
      <div>
        <button type="button" className={secondaryButtonClass} onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
