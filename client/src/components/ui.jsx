// Small shared bits of UI used across the product screens.

export const inputClass =
  'w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100';

export const primaryButtonClass =
  'rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50';

export const secondaryButtonClass =
  'rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-[#0a0a0a] hover:bg-neutral-50 disabled:opacity-50';

export const dangerButtonClass =
  'rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50';

// Shows an error message from the API (or anywhere else) inline on the page.
export function ErrorMessage({ message, testId }) {
  if (!message) return null;
  return (
    <p role="alert" data-testid={testId} className="text-sm text-red-600">
      {message}
    </p>
  );
}

// "1 source", "3 sources", "1,204 characters".
export function countLabel(count, singular, plural) {
  const number = Number(count) || 0;
  return `${number.toLocaleString('en-US')} ${number === 1 ? singular : plural}`;
}
