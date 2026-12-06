// Line icons from the M07 design (docs/specs/WillDo-M07-reference.html).
// They are decoration: the button or tile they sit in carries the label.

function Icon({ size, stroke, children }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
    >
      {children}
    </svg>
  );
}

export function PlusIcon({ size = 20, stroke = 1.75 }) {
  return (
    <Icon size={size} stroke={stroke}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function SendIcon() {
  return (
    <Icon size={20} stroke={1.75}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Icon>
  );
}

// Two sliders: the chat settings.
export function SettingsIcon() {
  return (
    <Icon size={20} stroke={1.75}>
      <path d="M4 8h8M18 8h2M4 16h2M12 16h8" />
      <circle cx="15" cy="8" r="2.5" />
      <circle cx="9" cy="16" r="2.5" />
    </Icon>
  );
}

// Points down, or up when the menu it belongs to is open.
export function ChevronIcon({ up = false }) {
  return (
    <Icon size={18} stroke={1.75}>
      <path d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
    </Icon>
  );
}

const OUTPUT_ICONS = {
  presentation: (
    <>
      <rect x="4" y="5" width="16" height="14" />
      <path d="M4 10h16M4 14.5h16" />
    </>
  ),
  summary: (
    <path d="M4 8c2.7-2 5.3 2 8 0s5.3 2 8 0M4 13c2.7-2 5.3 2 8 0s5.3 2 8 0M4 18c2.7-2 5.3 2 8 0s5.3 2 8 0" />
  ),
  email: (
    <>
      <rect x="3.5" y="6" width="17" height="12" />
      <path d="M3.5 6.5l8.5 6 8.5-6" />
    </>
  ),
  // Any output type the user created.
  custom: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M4 12h16" />
    </>
  ),
};

// The icon on an output tile. `kind` is a built-in type id, or anything else
// for a type the user created.
export function OutputIcon({ kind }) {
  return (
    <Icon size={22} stroke={1.5}>
      {OUTPUT_ICONS[kind] || OUTPUT_ICONS.custom}
    </Icon>
  );
}
