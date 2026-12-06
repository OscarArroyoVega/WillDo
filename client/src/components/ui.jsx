// Small shared bits of UI used across the product screens.
// The classes are defined in index.css.

export const inputClass = 'input';

// Black: the main action of a form (Send, Approve, Save).
export const primaryButtonClass = 'btn btn-primary';

// White with a black line: every other button.
export const secondaryButtonClass = 'btn';

// Shows an error message from the API (or anywhere else) inline on the page.
export function ErrorMessage({ message, testId }) {
  if (!message) return null;
  return (
    <p role="alert" data-testid={testId} className="error-text">
      {message}
    </p>
  );
}

// "1 source", "3 sources", "1,204 characters".
export function countLabel(count, singular, plural) {
  const number = Number(count) || 0;
  return `${number.toLocaleString('en-US')} ${number === 1 ? singular : plural}`;
}
