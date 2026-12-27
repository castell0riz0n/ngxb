import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { Type } from '@angular/core';
import { userEvent } from 'vitest/browser';

/** The first element that matches, which must exist. */
export const el = <E extends HTMLElement = HTMLElement>(selector: string): E =>
  document.querySelector<E>(selector)!;

/** Where it was seen last. At the start of a file, nobody knows. */
let mouse = '';
window.addEventListener('pointermove', (event) => (mouse = `${event.clientX},${event.clientY}`), {
  capture: true,
});

/**
 * Puts the mouse in the bottom left corner. Where an earlier test left it, it would enter what
 * appears there. `userEvent.unhover` moves it to the middle, where dialogs open.
 */
export async function parkMouse(): Promise<void> {
  const [x, y] = [0, window.innerHeight - 1];
  if (mouse === `${x},${y}`) return;
  const html = document.documentElement;
  try {
    await userEvent.hover(html, { position: { x, y }, force: true, timeout: 5_000 });
  } catch (error) {
    // With many tests at once, WebKit sometimes never ends the move. The test can still pass.
    console.warn('The mouse could not be put away.', error);
  }
}

/** What people do with the clipboard. Firefox gives an event of a script an empty one, unless it is put in like this. */
export function clipboardEvent(type: 'cut' | 'paste', clipboardData: DataTransfer): ClipboardEvent {
  const event = new ClipboardEvent(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', { value: clipboardData });
  return event;
}

/**
 * Focuses an editor of ProseMirror. In the 20 ms after that, it puts the caret back to where it was
 * before, which would undo what a test selects at once. Nobody is that fast.
 */
export async function enter(editor: HTMLElement): Promise<void> {
  editor.focus();
  await new Promise((resolve) => setTimeout(resolve, 40));
}

/** What a test does to a component, waiting each time until everything is drawn. */
export class Page<T> {
  readonly host: T;

  private constructor(readonly fixture: ComponentFixture<T>) {
    this.host = fixture.componentInstance;
  }

  static async open<T>(type: Type<T>, setup: (host: T) => void = () => {}): Promise<Page<T>> {
    const page = new Page(TestBed.createComponent(type));
    setup(page.host);
    await page.settle();
    return page;
  }

  async settle(): Promise<void> {
    await this.fixture.whenStable();
    await this.fixture.whenStable();
  }

  async click(target: string | HTMLElement): Promise<void> {
    await userEvent.click(typeof target === 'string' ? el(target) : target, { timeout: 10_000 });
    await this.settle();
  }

  /** Clicks a point of the window, whatever is there. */
  async clickAt(x: number, y: number): Promise<void> {
    await userEvent.click(document.documentElement, { position: { x, y }, force: true });
    await this.settle();
  }

  async press(keys: string): Promise<void> {
    await userEvent.keyboard(keys);
    await this.settle();
  }
}

/** Every class in the page's stylesheets that matches the pattern. */
export function styledClasses(pattern: RegExp): string[] {
  const found = new Set<string>();
  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule) {
        for (const [, name] of rule.selectorText.matchAll(/\.((?:\\[0-9a-f]+ |\\.|[\w-])+)/g)) {
          const plain = name
            .replace(/\\([0-9a-f]+) /g, (_, code) => String.fromCodePoint(parseInt(code, 16)))
            .replace(/\\(.)/g, '$1');
          if (pattern.test(plain)) found.add(plain);
        }
      }
      if ('cssRules' in rule) visit(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of document.styleSheets) visit(sheet.cssRules);
  return [...found].sort();
}

/** Whether the coloured edge of the arrow has a width. In Bootstrap, only one of them follows RTL. */
export function expectVisibleArrow(arrow: Element, side: string): void {
  const style = getComputedStyle(arrow, '::before');
  expect(parseFloat(style.getPropertyValue(`border-${side}-width`))).toBeGreaterThan(0);
  expect(style.getPropertyValue(`border-${side}-color`)).not.toBe('rgba(0, 0, 0, 0)');
}
