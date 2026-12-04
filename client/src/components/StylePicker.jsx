import { OUTPUT_STYLES } from './outputStyles.js';

// The four output-style buttons. Exactly one is pressed at a time.
export default function StylePicker({ value, onChange, disabled }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Output style">
      <span className="mr-1 text-sm font-medium text-neutral-600">Output style</span>
      {OUTPUT_STYLES.map((style) => {
        const selected = style.value === value;
        return (
          <button
            key={style.value}
            type="button"
            data-testid={`style-${style.value}`}
            aria-pressed={selected ? 'true' : 'false'}
            disabled={disabled}
            onClick={() => onChange(style.value)}
            className={
              'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ' +
              (selected
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-neutral-300 bg-white text-[#0a0a0a] hover:border-indigo-400')
            }
          >
            {style.label}
          </button>
        );
      })}
    </div>
  );
}
