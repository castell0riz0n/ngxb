import { TestBed } from '@angular/core/testing';
import { BsOverlayStackService } from './overlay-stack';

describe('BsOverlayStackService', () => {
  const press = (target: EventTarget = document.body, prevented = false) => {
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    if (prevented) event.preventDefault();
    target.dispatchEvent(event);
    return event;
  };
  const layer = (dismiss: () => void) => ({ element: document.body, dismiss });

  it('sends Escape to the topmost layer only', () => {
    const stack = TestBed.inject(BsOverlayStackService);
    const [lower, upper] = [vi.fn(), vi.fn()];
    const removeLower = stack.add(layer(lower));
    const removeUpper = stack.add(layer(upper));
    expect(stack.size()).toBe(2);
    expect(press().defaultPrevented).toBe(true);
    expect([lower, upper].map((fn) => fn.mock.calls.length)).toEqual([0, 1]);
    removeUpper();
    removeUpper();
    press();
    expect(lower).toHaveBeenCalledTimes(1);
    removeLower();
    expect(stack.size()).toBe(0);
    expect(press().defaultPrevented).toBe(false);
  });

  it('leaves alone what something else has handled', () => {
    const stack = TestBed.inject(BsOverlayStackService);
    const dismiss = vi.fn();
    const remove = stack.add(layer(dismiss));
    press(document.body, true);
    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    dialog.showModal();
    // The app's own dialog lies above every layer, and the browser closes it.
    expect(press(dialog).defaultPrevented).toBe(false);
    dialog.remove();
    // An open native popover also closes by itself.
    const popover = document.createElement('div');
    popover.popover = 'auto';
    document.body.append(popover);
    popover.showPopover();
    expect(press().defaultPrevented).toBe(false);
    popover.remove();
    expect(dismiss).not.toHaveBeenCalled();
    press();
    expect(dismiss).toHaveBeenCalledTimes(1);
    remove();
  });

  it('skips a layer that wants focus inside it, unless it has it', () => {
    const stack = TestBed.inject(BsOverlayStackService);
    const [lower, upper] = [vi.fn(), vi.fn()];
    const element = document.createElement('div');
    document.body.append(element);
    const removes = [
      stack.add(layer(lower)),
      stack.add({ element, dismiss: upper, needsFocus: true }),
    ];
    press();
    expect([lower, upper].map((fn) => fn.mock.calls.length)).toEqual([1, 0]);
    press(element);
    expect([lower, upper].map((fn) => fn.mock.calls.length)).toEqual([1, 1]);
    removes.forEach((remove) => remove());
    element.remove();
  });

  // Safari ends the composing first, and then only the old key code tells.
  it.each([{ isComposing: true }, { keyCode: 229 }])(
    'ignores Escape while composing: %o',
    (how) => {
      const stack = TestBed.inject(BsOverlayStackService);
      const dismiss = vi.fn();
      const remove = stack.add(layer(dismiss));
      const event = { key: 'Escape', bubbles: true, cancelable: true, ...how };
      document.body.dispatchEvent(new KeyboardEvent('keydown', event));
      expect(dismiss).not.toHaveBeenCalled();
      remove();
    },
  );
});
