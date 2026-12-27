/**
 * Control with the left Shift is left to right, and with the right one right to left, as people
 * who write in both directions know it from Windows. Only once the keys are up again, and nothing
 * else was pressed: Control+Shift+Z is something else.
 */
export class ɵDirectionKeys {
  private shift = '';
  private found: 'ltr' | 'rtl' | null = null;

  /** Call for every key that goes down. */
  press({ key, code, ctrlKey, shiftKey, altKey, metaKey }: KeyboardEvent): void {
    if (key === 'Shift') this.shift = code;
    const isPair = (key === 'Shift' && ctrlKey) || (key === 'Control' && shiftKey);
    this.found =
      isPair && !altKey && !metaKey ? (this.shift === 'ShiftRight' ? 'rtl' : 'ltr') : null;
  }

  /** Call for every key that comes up. */
  release(): 'ltr' | 'rtl' | null {
    const { found } = this;
    this.found = null;
    return found;
  }
}
