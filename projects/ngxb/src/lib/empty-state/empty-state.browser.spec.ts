import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsEmptyState } from './public-api';

@Component({
  imports: [BsEmptyState],
  template: `
    <main>
      <h1>Trips</h1>
      <h2>This year</h2>
      <bs-empty-state
        id="full"
        title="No trips yet"
        [description]="description()"
        [headingLevel]="level()"
        [compact]="compact()"
      >
        <svg bsEmptyIcon width="1em" height="1em"><circle cx="8" cy="8" r="8" /></svg>
        <div bsEmptyActions><button class="btn-solid theme-primary">Plan one</button></div>
      </bs-empty-state>
      <bs-empty-state id="plain" title="Nothing found" />
    </main>
  `,
})
class Host {
  readonly description = signal<string | undefined>('Plan your first one.');
  readonly level = signal(3);
  readonly compact = signal(false);
}

const full = () => el('#full');
const height = (selector: string) => el(selector).getBoundingClientRect().height;

describe('bs-empty-state', () => {
  it('has an icon, a heading, a text and something to do, in this order', async () => {
    const page = await Page.open(Host);
    const heading = full().querySelector('[role=heading]')!;
    expect(heading.textContent).toBe('No trips yet');
    expect(heading.ariaLevel).toBe('3');
    const tops = ['svg', '[role=heading]', 'p', 'button'].map(
      (selector) => full().querySelector(selector)!.getBoundingClientRect().top,
    );
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(full().hasAttribute('title'), 'no tooltip').toBe(false);

    page.host.level.set(4);
    page.host.description.set(undefined);
    await page.settle();
    expect(heading.ariaLevel).toBe('4');
    expect(full().querySelector('p')).toBeNull();
  });

  it('leaves no gaps for what is not there', async () => {
    await Page.open(Host);
    const [title] = el('#plain').querySelectorAll('[role=heading]');
    // Only the padding, 3rem on either side.
    expect(height('#plain')).toBeCloseTo(title.getBoundingClientRect().height + 96, 0);
  });

  it('can be smaller', async () => {
    const page = await Page.open(Host);
    const before = height('#full');
    page.host.compact.set(true);
    await page.settle();
    expect(height('#full')).toBeLessThan(before - 64);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    onTestFinished(() => document.documentElement.removeAttribute('data-bs-theme'));
    await Page.open(Host);
    await expectAccessible();
  });
});
