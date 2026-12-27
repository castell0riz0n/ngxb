/**
 * Puts a text in the clipboard, and tries the older way where the browser refuses. `beside` is an
 * element of the dialog that is open, if there is one: nothing outside of it can be selected.
 */
export async function ɵcopyText(
  document: Document,
  text: string,
  beside: Element | null = document.activeElement,
): Promise<void> {
  try {
    // Missing on a page without https.
    await document.defaultView!.navigator.clipboard.writeText(text);
  } catch (error) {
    if (!copyOldWay(document, text, beside)) throw error;
  }
}

function copyOldWay(document: Document, text: string, beside: Element | null): boolean {
  const { activeElement, body } = document;
  const area = document.createElement('textarea');
  area.value = text;
  area.readOnly = true;
  area.style.cssText = 'position: fixed; inset: 0 auto auto 0; opacity: 0';
  if (beside && beside !== body) beside.after(area);
  else body.append(area);
  area.select();
  try {
    return document.execCommand('copy');
  } finally {
    area.remove();
    (activeElement as HTMLElement | null)?.focus({ preventScroll: true });
  }
}
