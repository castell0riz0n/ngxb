import { Component, signal } from '@angular/core';
import { Page } from '../../../testing/dom';
import { ɵBsTools } from './roving';

@Component({
  imports: [ɵBsTools],
  template: `
    <div bsTools aria-label="Tools" [dir]="dir()">
      <button>a</button>
      <span><button>b</button></span>
      <div popover="manual"><button>in a menu</button></div>
      @if (hasMore()) {
        <button>c</button>
      }
    </div>
    <button>after</button>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly hasMore = signal(true);
}
const focused = () => document.activeElement!.textContent;

describe('ɵBsTools', () => {
  it.each([
    ['ltr', 'ArrowRight', 'ArrowLeft'],
    ['rtl', 'ArrowLeft', 'ArrowRight'],
  ] as const)('is one stop, and has arrow keys, in %s', async (dir, next, previous) => {
    const page = await Page.open(Host, (host) => host.dir.set(dir));
    await page.press('{Tab}');
    expect(focused()).toBe('a');
    await page.press(`{${next}}`);
    expect(focused()).toBe('b');
    await page.press(`{${next}}{${next}}`);
    expect(focused()).toBe('a');
    await page.press(`{${previous}}`);
    expect(focused()).toBe('c');
    await page.press('{Home}{End}{Tab}');
    expect(focused()).toBe('after');
    await page.press('{Shift>}{Tab}{/Shift}');
    expect(focused()).toBe('c');
    // It must stay in reach when the button with the focus goes.
    page.host.hasMore.set(false);
    await page.settle();
    document.querySelectorAll('button')[3].focus();
    await page.press('{Shift>}{Tab}{/Shift}');
    expect(focused()).toBe('a');
  });
});
