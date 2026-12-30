/** Puts what people type, paste or drop into a field in order, and leaves the caret where it was. */
export function ɵcleanField(
  field: HTMLInputElement | HTMLTextAreaElement,
  clean: (text: string) => string,
): void {
  const update = (event: Event) => {
    // Some keyboards still work on the text.
    if ((event as InputEvent).isComposing) return;
    const { value, selectionStart } = field;
    const text = clean(value);
    if (text === value) return;
    const caret = clean(value.slice(0, selectionStart ?? value.length)).length;
    field.value = text;
    if (field.ownerDocument.activeElement === field) field.setSelectionRange(caret, caret);
    // Forms have only heard of what was there before.
    if (event.type === 'compositionend') field.dispatchEvent(new Event('input', { bubbles: true }));
  };
  // Before the forms hear of it.
  field.addEventListener('input', update, true);
  field.addEventListener('compositionend', update, true);
}
