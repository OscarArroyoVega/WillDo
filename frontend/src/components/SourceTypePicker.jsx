// The source types under "Add a source": the ones that work first, then the
// ones that are planned. Types marked `soon` are shown with a dashed line so
// the list is complete, but they cannot be picked.
const TYPES = [
  { id: 'file', label: 'Text file', hint: '.txt or .md' },
  { id: 'folder', label: 'Folder', hint: '.txt, .md, .csv' },
  { id: 'youtube', label: 'YouTube', hint: 'Video transcript' },
  { id: 'text', label: 'Copied text', hint: 'Paste it in' },
];
const PLANNED = [
  { id: 'drive', label: 'Docs and Slides', soon: true },
  { id: 'website', label: 'Website', soon: true },
];

// `catalog` holds the owner-published connections for this user, if any.
// `value` is the picked type's id, or null when none is picked.
export default function SourceTypePicker({ catalog, value, disabled, onChange }) {
  const types = [
    ...TYPES,
    ...catalog.map((entry) => ({
      id: 'connection:' + entry.id,
      label: entry.title,
      hint: entry.kind,
    })),
    ...PLANNED,
  ];

  return (
    <div
      className="source-types"
      role="group"
      aria-labelledby="add-source-label"
      data-testid="source-type-picker"
    >
      {types.map((type) => (
        <button
          key={type.id}
          type="button"
          className={'source-type' + (type.soon ? ' source-type-soon' : '')}
          data-testid={'source-type-' + type.id.split(':')[0]}
          aria-pressed={value === type.id}
          disabled={disabled || type.soon}
          onClick={() => onChange(type.id)}
        >
          <strong>{type.label}</strong>
          <span>{type.soon ? 'Coming soon' : type.hint}</span>
        </button>
      ))}
    </div>
  );
}
