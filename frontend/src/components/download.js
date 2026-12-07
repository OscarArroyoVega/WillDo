// Turns the export response { filename, mime_type, content } into a file download.
export function downloadFile({ filename, mime_type, content }) {
  const blob = new Blob([content], { type: mime_type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before freeing the URL.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Puts text on the clipboard. Returns true when it worked.
//
// `host` is the element the old way works in. From an open window (a modal
// <dialog>) pass the dialog: the browser lets nothing outside it take focus,
// so a text box added to <body> could not be selected.
export async function copyText(text, host = document.body) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, or the clipboard permission was refused: use the old way.
    const focused = document.activeElement;
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    host.appendChild(area);
    // The copy command takes the selection of the focused box. Without the
    // focus it would take whatever the user had selected on the page.
    area.focus();
    area.select();
    let ok = false;
    try {
      ok = document.activeElement === area && document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    if (focused && typeof focused.focus === 'function') focused.focus();
    return ok;
  }
}
