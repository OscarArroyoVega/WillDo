import { useEffect, useRef } from 'react';
export default function EvidenceDialog({ reference, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (reference) dialog.current.showModal();
  }, [reference]);
  if (!reference) return null;
  return (
    <dialog
      ref={dialog}
      aria-labelledby="evidence-heading"
      onClose={onClose}
      className="evidence-dialog"
    >
      <form method="dialog">
        <button className="quiet" autoFocus>
          Close
        </button>
      </form>
      <p className="overline">Source reference</p>
      <h2 id="evidence-heading">{reference.title}</h2>
      <p className="location">{reference.locator || 'Original source'}</p>
      <blockquote>{reference.excerpt || 'This older answer saved a source title only.'}</blockquote>
    </dialog>
  );
}
