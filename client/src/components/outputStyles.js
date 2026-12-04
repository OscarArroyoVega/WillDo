// The four output styles fixed by the API contract, in display order.
export const OUTPUT_STYLES = [
  { value: 'summary', label: 'Summary' },
  { value: 'bullet_points', label: 'Bullet points' },
  { value: 'briefing_doc', label: 'Briefing doc' },
  { value: 'faq', label: 'FAQ' },
];

export function styleLabel(value) {
  const match = OUTPUT_STYLES.find((style) => style.value === value);
  return match ? match.label : value || '';
}
