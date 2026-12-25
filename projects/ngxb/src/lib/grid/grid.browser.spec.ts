import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsGrid, BsGridCell, BsGridCellWidget, BsGridRow } from './public-api';

@Component({
  imports: [BsGrid, BsGridCell, BsGridCellWidget, BsGridRow],
  template: `
    <h1>Text</h1>
    <button id="before" class="btn-outline">Before</button>
    <div [dir]="dir()">
      <table
        bsGrid
        aria-label="Seats"
        [enableSelection]="selection()"
        [multi]="multi()"
        selectionMode="explicit"
        rowWrap="nowrap"
        colWrap="nowrap"
        [disabled]="disabled()"
      >
        <thead>
          <tr bsGridRow>
            <th bsGridCell id="head-a" scope="col" [selectable]="false">Name</th>
            <th bsGridCell id="head-b" scope="col" [selectable]="false">Seat</th>
            <th bsGridCell id="head-c" scope="col" [selectable]="false">Change</th>
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row) {
            <tr bsGridRow [id]="'row' + row">
              <th bsGridCell [id]="'a' + row" scope="row" [selectable]="false">Person {{ row }}</th>
              <td bsGridCell [id]="'b' + row" [disabled]="row === 3" [(selected)]="chosen">
                Seat {{ row }}
              </td>
              <td bsGridCell [id]="'c' + row">
                @if (row === 1) {
                  <button
                    class="btn-outline"
                    bsGridCellWidget
                    id="press"
                    (click)="log.push('press')"
                  >
                    Change
                  </button>
                } @else if (row === 2) {
                  <div
                    bsGridCellWidget
                    id="edit"
                    widgetType="editable"
                    [focusTarget]="field"
                    (activated)="log.push('activated')"
                    (deactivated)="log.push('deactivated')"
                  >
                    <input #field id="field" aria-label="Seat" value="12" />
                  </div>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    <button id="after" class="btn-outline">After</button>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly rows = signal([1, 2, 3]);
  readonly selection = signal(false);
  readonly multi = signal(false);
  readonly disabled = signal(false);
  readonly chosen = signal(false);
  readonly log: string[] = [];
}

const focused = () => document.activeElement?.id;
const active = () => [...document.querySelectorAll('.table-active')].map(({ id }) => id);

async function press(page: Page<unknown>, ...keys: string[]) {
  for (const key of keys) await page.press(key.length > 1 && key[0] !== '{' ? `{${key}}` : key);
}

describe('table[bsGrid]', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('has the right roles', async () => {
    await Page.open(Host);
    expect(el('table').className).toBe('table');
    expect(el('table').getAttribute('role')).toBe('grid');
    const roles = ['#row1', '#head-a', '#a1', '#b1'].map((id) => el(id).getAttribute('role'));
    expect(roles).toEqual(['row', 'columnheader', 'rowheader', 'gridcell']);
    expect(el('#b1').hasAttribute('aria-selected')).toBe(false);
  });

  it.each([
    ['ltr', 'ArrowRight', 'ArrowLeft'],
    ['rtl', 'ArrowLeft', 'ArrowRight'],
  ] as const)('moves from cell to cell, %s', async (dir, next, previous) => {
    const page = await Page.open(Host);
    page.host.dir.set(dir);
    await page.settle();
    el('#head-a').focus();
    const steps: [string, string][] = [
      ['ArrowDown', 'a1'],
      [next, 'b1'],
      ['ArrowDown', 'b2'],
      [previous, 'a2'],
      [previous, 'a2'],
      ['ArrowUp', 'a1'],
      ['End', 'press'],
      ['Home', 'a1'],
    ];
    for (const [key, id] of steps) {
      await press(page, key);
      expect([key, focused()]).toEqual([key, id]);
    }
    await page.press('{Control>}{End}{/Control}');
    expect(focused()).toBe('c3');
    await page.press('{Control>}{Home}{/Control}');
    expect(focused()).toBe('head-a');
  });

  it('is one stop for Tab', async () => {
    const page = await Page.open(Host);
    el('#b2').focus();
    await page.settle();
    expect(document.querySelectorAll('table [tabindex="0"], table[tabindex="0"]').length).toBe(1);
    expect(el('#b2').tabIndex).toBe(0);
  });

  it('chooses cells with the keyboard and the mouse', async () => {
    const page = await Page.open(Host, (host) => host.selection.set(true));
    expect(el('#b1').ariaSelected).toBe('false');
    await page.click('#c3');
    expect(active()).toEqual(['c3']);
    expect(el('#c3').ariaSelected).toBe('true');
    el('#a3').focus();
    // Not to be chosen itself, but the choice before it is taken back.
    await press(page, ' ');
    expect(active()).toEqual([]);
    await page.click('#b1');
    expect(page.host.chosen()).toBe(true);
    page.host.chosen.set(false);
    await page.settle();
    expect(active()).not.toContain('b1');
  });

  it('chooses several with multi, but no disabled one', async () => {
    const page = await Page.open(Host, (host) => {
      host.selection.set(true);
      host.multi.set(true);
    });
    await page.click('#c3');
    await page.click('#c1');
    expect(active()).toEqual(['c1', 'c3']);
    expect(el('table').getAttribute('aria-multiselectable')).toBe('true');
    el('#b3').focus();
    await press(page, 'Enter');
    expect(active()).toEqual(['c1', 'c3']);
    expect(el('#b3').ariaDisabled).toBe('true');
  });

  it('presses a button in a cell', async () => {
    const page = await Page.open(Host);
    el('#b1').focus();
    await press(page, 'End', 'Enter');
    expect(page.host.log).toEqual(['press']);
    await press(page, 'ArrowDown');
    expect(focused()).toBe('field');
  });

  it('edits a field in a cell, and leaves the arrows to it meanwhile', async () => {
    const page = await Page.open(Host);
    el('#b2').focus();
    await press(page, 'End', 'Enter');
    expect(page.host.log).toEqual(['activated']);
    await press(page, 'Home', 'ArrowRight');
    expect(focused()).toBe('field');
    expect(el<HTMLInputElement>('#field').selectionStart).toBe(1);
    await press(page, 'Enter');
    expect(page.host.log).toEqual(['activated', 'deactivated']);
    await press(page, 'Home');
    expect(focused()).toBe('a2');
  });

  it.each(['ف', '۷', '{Backspace}'])('also edits it when someone types %s', async (key) => {
    const page = await Page.open(Host);
    el('#b2').focus();
    await press(page, 'End');
    expect(focused()).toBe('field');
    await page.press(key);
    expect(page.host.log).toEqual(['activated']);
    await press(page, 'ArrowUp', 'Home');
    expect(focused()).toBe('field');
  });

  it('keeps focus in the table when the row with focus goes', async () => {
    const page = await Page.open(Host);
    el('#b2').focus();
    await page.settle();
    page.host.rows.set([1, 3]);
    await page.settle();
    expect(document.activeElement?.closest('table')).not.toBeNull();
  });

  it('does nothing while disabled', async () => {
    const page = await Page.open(Host, (host) => {
      host.selection.set(true);
      host.disabled.set(true);
    });
    el('#c3').click();
    await page.settle();
    expect(active()).toEqual([]);
    expect(el('table').ariaDisabled).toBe('true');
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    const page = await Page.open(Host, (host) => host.selection.set(true));
    await page.click('#c3');
    await expectAccessible();
  });
});
