import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsAccordionItem } from './public-api';

@Component({
  imports: [BsAccordionItem],
  template: `
    <h1>Trips</h1>
    <button id="before" class="btn-outline" tabindex="0">Before</button>
    <div class="accordion">
      <details id="one" bsAccordionItem name="trip" [(open)]="one">
        <summary class="accordion-header">One</summary>
        <div class="accordion-body">First</div>
      </details>
      <details id="two" bsAccordionItem name="trip" [(open)]="two">
        <summary class="accordion-header">Two</summary>
        <div class="accordion-body">
          Second
          <details id="inner">
            <summary>Inner</summary>
          </details>
        </div>
      </details>
      <details id="alone" bsAccordionItem>
        <summary class="accordion-header">Alone</summary>
        <div class="accordion-body">Third</div>
      </details>
    </div>
  `,
})
class Host {
  readonly one = signal(true);
  readonly two = signal(false);
}

const isOpen = (id: string) => el<HTMLDetailsElement>('#' + id).open;
const header = (id: string) => el(`#${id} > summary`);

describe('details[bsAccordionItem]', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  const state = (page: Page<Host>) => [page.host.one(), page.host.two()];

  it('opens one of a name at a time, and tells the app', async () => {
    const page = await Page.open(Host);
    expect(el('#one').classList.contains('accordion-item')).toBe(true);
    expect(isOpen('one')).toBe(true);
    await page.click(header('two'));
    expect([isOpen('one'), isOpen('two')]).toEqual([false, true]);
    await vi.waitFor(() => expect(state(page)).toEqual([false, true]));
    await page.click(header('two'));
    await vi.waitFor(() => expect(state(page)).toEqual([false, false]));
  });

  it('follows the app', async () => {
    const page = await Page.open(Host);
    page.host.two.set(true);
    await page.settle();
    expect([isOpen('one'), isOpen('two')]).toEqual([false, true]);
    await vi.waitFor(() => expect(state(page)).toEqual([false, true]));
    page.host.one.set(true);
    await page.settle();
    await vi.waitFor(() => expect(state(page)).toEqual([true, false]));
    page.host.one.set(false);
    await page.settle();
    expect(isOpen('one')).toBe(false);
  });

  it('settles on one when the app asks for two', async () => {
    const page = await Page.open(Host, (host) => host.two.set(true));
    await vi.waitFor(() => expect(state(page).filter(Boolean)).toHaveLength(1));
    expect(state(page)).toEqual([isOpen('one'), isOpen('two')]);
  });

  it('works with the keyboard, and without a name or a binding', async () => {
    const page = await Page.open(Host);
    header('alone').focus();
    await page.press('{Enter}');
    expect([isOpen('alone'), isOpen('one')]).toEqual([true, true]);
    await page.press(' ');
    expect(isOpen('alone')).toBe(false);
  });

  it('does not take what is inside for itself', async () => {
    const page = await Page.open(Host, (host) => {
      host.one.set(false);
      host.two.set(true);
    });
    await page.click(header('inner'));
    await page.click(header('inner'));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(page.host.two()).toBe(true);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    await Page.open(Host);
    await new Promise((resolve) => setTimeout(resolve, 300));
    await expectAccessible();
  });

  it('only uses classes that Bootstrap has', () => {
    expect(styledClasses(/^accordion/)).toEqual([
      'accordion',
      'accordion-body',
      'accordion-flush',
      'accordion-gap',
      'accordion-header',
      'accordion-icon',
      'accordion-item',
      'accordion-sm',
    ]);
  });
});
