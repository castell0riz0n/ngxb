import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsMenu, BsMenuCheck, BsMenuRadio, BsMenuRadioGroup, BsMenuToggle } from './public-api';

@Component({
  imports: [BsMenu, BsMenuCheck, BsMenuRadio, BsMenuRadioGroup, BsMenuToggle],
  template: `
    <h1>Text</h1>
    <form (submit)="sent.set(true); $event.preventDefault()">
      <button type="button" class="btn-outline" id="toggle" [bsMenuToggle]="menu">View</button>
      <div bsMenu #menu="bsMenu" id="menu" [autoClose]="autoClose()">
        <button id="ruler" [(bsMenuCheck)]="ruler">
          Ruler <span class="menu-item-check" aria-hidden="true">x</span>
        </button>
        <button id="grid" bsMenuCheck disabled>Grid</button>
        <hr class="menu-divider" />
        <div id="sizes" aria-label="Size" [(bsMenuRadioGroup)]="size">
          @for (option of sizes; track option.id) {
            <button [id]="option.id" [bsMenuRadio]="option">{{ option.id }}</button>
          }
        </div>
      </div>
    </form>
  `,
})
class Host {
  readonly sizes = [{ id: 'small' }, { id: 'large' }];
  readonly size = signal<{ id: string } | null>(this.sizes[0]);
  readonly ruler = signal(false);
  readonly sent = signal(false);
  readonly autoClose = signal<boolean | 'outside'>('outside');
}

const state = (id: string) => [
  el(id).role,
  el(id).ariaChecked,
  el(id).classList.contains('selected'),
];

describe('items to check in a menu', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('turns one on and off', async () => {
    const page = await Page.open(Host);
    await page.click('#toggle');
    expect(el('#ruler').className).toBe('menu-item');
    expect(state('#ruler')).toEqual(['checkbox', 'false', false]);
    await page.click('#ruler');
    expect(page.host.ruler()).toBe(true);
    expect(state('#ruler')).toEqual(['checkbox', 'true', true]);
    expect(getComputedStyle(el('#ruler .menu-item-check')).visibility).toBe('visible');
    // Safari does not focus a button that is clicked.
    el('#ruler').focus();
    await page.press('{Enter}');
    expect(page.host.ruler()).toBe(false);
    expect(page.host.sent()).toBe(false);
    el('#grid').click();
    await page.settle();
    expect(state('#grid')).toEqual(['checkbox', 'false', false]);
  });

  it('chooses one of several', async () => {
    const page = await Page.open(Host);
    await page.click('#toggle');
    expect(el('#sizes').role).toBe('radiogroup');
    expect(state('#small')).toEqual(['radio', 'true', true]);
    el('#ruler').focus();
    await page.press('{ArrowDown}');
    await page.press('{ArrowDown}');
    expect(document.activeElement?.id).toBe('large');
    await page.press(' ');
    expect(page.host.size()).toBe(page.host.sizes[1]);
    expect(state('#small')).toEqual(['radio', 'false', false]);
    expect(state('#large')).toEqual(['radio', 'true', true]);
    page.host.size.set(null);
    await page.settle();
    expect(state('#large')).toEqual(['radio', 'false', false]);
  });

  it('closes the menu as other items do', async () => {
    const page = await Page.open(Host, (host) => host.autoClose.set(true));
    await page.click('#toggle');
    await page.click('#large');
    expect(el('#menu').classList).not.toContain('show');
    expect(page.host.size()).toBe(page.host.sizes[1]);
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    const page = await Page.open(Host);
    await page.click('#toggle');
    await expectAccessible();
  });
});
