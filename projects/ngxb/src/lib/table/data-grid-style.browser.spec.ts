import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsAppearance, provideBsConfig } from '@whiteink/ngxb';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsColumn, BsDataGrid, BsGridDensity } from './public-api';

interface Crate {
  id: number;
  what: string;
  weight: number;
}

@Component({
  imports: [BsColumn, BsDataGrid],
  template: `
    <h1>Cargo</h1>
    <div [style]="variables()">
      <bs-data-grid
        aria-label="Cargo"
        [data]="data"
        [rowId]="byId"
        selectable="multiple"
        [selection]="[2]"
        showExport
        [appearance]="appearance()"
        [density]="density()"
        [tableClass]="tableClass()"
        headerClass="my-head"
        toolbarClass="my-tools"
        [rowClass]="rowClass()"
      >
        <ng-container
          bsColumn="what"
          header="What"
          headerClass="what-head"
          cellClass="what-cell"
          align="center"
          [(width)]="width"
        />
        <ng-container
          bsColumn="weight"
          header="Weight"
          type="number"
          filterable
          [cellClass]="heavy"
        />
      </bs-data-grid>
    </div>
  `,
})
class Host {
  readonly data: Crate[] = [1, 2, 3].map((id) => ({ id, what: `Crate ${id}`, weight: id * 10 }));
  readonly variables = signal('');
  readonly appearance = signal<BsAppearance | undefined>(undefined);
  readonly density = signal<BsGridDensity>('comfortable');
  readonly tableClass = signal<string | undefined>('my-table');
  readonly rowClass = signal<string | ((crate: Crate) => string)>(({ id }: Crate) =>
    id === 3 ? 'theme-danger last' : '',
  );
  readonly width = signal<string | undefined>('10rem');
  readonly byId = (crate: Crate) => crate.id;
  readonly heavy = (_: Crate, weight: unknown) => (Number(weight) > 15 ? 'heavy' : '');
}

const cell = (row: number, column: number) =>
  document.querySelectorAll<HTMLTableRowElement>('tbody tr')[row].cells[column];
const styleOf = (element: Element) => getComputedStyle(element);

describe('styling bs-data-grid', () => {
  it('takes classes for its parts, and by row and by value', async () => {
    const page = await Page.open(Host);
    expect(el('table').matches('.table.my-table')).toBe(true);
    expect(el('thead').matches('.my-head')).toBe(true);
    expect(el('.toolbar').matches('.my-tools')).toBe(true);
    const rows = [...document.querySelectorAll('tbody tr')];
    expect(rows.map((row) => row.matches('.theme-danger.last'))).toEqual([false, false, true]);
    // What it sets itself stays.
    expect(rows[1].matches('.table-active')).toBe(true);
    expect(el('th').matches('.what-head')).toBe(true);
    expect(rows.every((row) => row.querySelector('.what-cell'))).toBe(true);
    expect(rows.map((row) => !!row.querySelector('.heavy'))).toEqual([false, true, true]);
    // An empty box must not look like a full one there.
    const boxes = document.querySelectorAll('tbody .check');
    expect(styleOf(boxes[2]).backgroundColor).toBe(styleOf(boxes[0]).backgroundColor);
    page.host.rowClass.set('all');
    await page.settle();
    expect(document.querySelectorAll('tbody tr.all')).toHaveLength(3);
    // The colours of a theme reach the cells of the row.
    page.host.rowClass.set(({ id }) => (id === 3 ? 'theme-danger' : ''));
    await page.settle();
    expect(styleOf(cell(2, 1)).backgroundColor).not.toBe(styleOf(cell(0, 1)).backgroundColor);
  });

  it('puts the values of a column where it says', async () => {
    await Page.open(Host);
    expect(styleOf(cell(0, 1)).textAlign).toBe('center');
    expect(styleOf(el('th')).textAlign).toBe('center');
    expect(styleOf(cell(0, 2)).textAlign).toBe('end');
  });

  it('reads its CSS variables from any element around it', async () => {
    const page = await Page.open(Host, (host) =>
      host.variables.set(`
        --ngxb-data-grid-bg: rgb(1, 1, 1);
        --ngxb-data-grid-color: rgb(250, 250, 250);
        --ngxb-data-grid-border-color: rgb(2, 2, 2);
        --ngxb-data-grid-cell-padding-x: 20px;
        --ngxb-data-grid-cell-padding-y: 10px;
        --ngxb-data-grid-font-size: 13px;
        --ngxb-data-grid-radius: 9px;
        --ngxb-data-grid-header-bg: rgb(3, 3, 3);
        --ngxb-data-grid-header-color: rgb(4, 250, 4);
        --ngxb-data-grid-header-font-size: 11px;
        --ngxb-data-grid-header-font-weight: 500;
        --ngxb-data-grid-row-stripe-bg: rgb(5, 5, 5);
        --ngxb-data-grid-row-selected-bg: rgb(6, 6, 6);
      `),
    );
    const [plain, chosen, striped] = [cell(0, 1), cell(1, 1), cell(2, 1)].map(styleOf);
    expect(plain.backgroundColor).toBe('rgb(1, 1, 1)');
    expect(plain.color).toBe('rgb(250, 250, 250)');
    expect(plain.borderBottomColor).toBe('rgb(2, 2, 2)');
    expect(plain.paddingInline).toBe('20px');
    expect(plain.paddingBlock).toBe('10px');
    expect(plain.fontSize).toBe('13px');
    expect(styleOf(el('.scroll')).borderRadius).toBe('9px');
    const head = styleOf(el('th'));
    expect(head.backgroundColor).toBe('rgb(3, 3, 3)');
    expect(head.color).toBe('rgb(4, 250, 4)');
    expect(head.fontSize).toBe('11px');
    expect(head.fontWeight).toBe('500');
    expect(chosen.boxShadow).toContain('rgb(6, 6, 6)');
    expect(chosen.backgroundImage).toContain('rgb(5, 5, 5)');
    expect(striped.backgroundImage).not.toContain('rgb(5, 5, 5)');
    page.host.density.set('compact');
    await page.settle();
    expect(plain.paddingBlock).toBe('5px');
  });

  it('marks the row under the mouse only when it has a colour for it', async () => {
    const page = await Page.open(Host);
    await page.click(cell(0, 1));
    expect(styleOf(cell(0, 1)).backgroundImage).not.toMatch(/rgb\(7, 7, 7\)/);
    page.host.variables.set('--ngxb-data-grid-row-hover-bg: rgb(7, 7, 7)');
    await page.settle();
    expect(styleOf(cell(0, 1)).backgroundImage).toContain('rgb(7, 7, 7)');
    expect(styleOf(cell(2, 1)).backgroundImage).not.toContain('rgb(7, 7, 7)');
  });

  it('has the appearances of the other components', async () => {
    const page = await Page.open(Host);
    const box = () => styleOf(el('.scroll'));
    expect(box().boxShadow).toBe('none');
    expect(styleOf(cell(0, 1)).borderBottomWidth).toBe('1px');
    page.host.appearance.set('elevated');
    await page.settle();
    expect(box().boxShadow).not.toBe('none');
    expect(box().borderRadius).not.toBe('0px');
    page.host.appearance.set('minimal');
    await page.settle();
    expect(box().boxShadow).toBe('none');
    expect(styleOf(cell(0, 1)).borderBottomWidth).toBe('0px');
    expect(styleOf(el('th')).borderBottomWidth).toBe('1px');
    page.host.appearance.set('unstyled');
    await page.settle();
    expect(el('table').matches('.table')).toBe(false);
    expect(el('table').matches('.my-table')).toBe(true);
    // It is still a grid for the keyboard.
    cell(0, 1).focus();
    await page.press('{ArrowDown}');
    expect(document.activeElement).toBe(cell(1, 1));
  });

  it('takes the look of all grids from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({
          grid: { appearance: 'elevated', tableClass: 'of-all', headerClass: 'unseen' },
        }),
      ],
    });
    await Page.open(Host, (host) => host.tableClass.set(undefined));
    expect(el('table').matches('.of-all')).toBe(true);
    expect(el('thead').matches('.my-head:not(.unseen)')).toBe(true);
    expect(styleOf(el('.scroll')).boxShadow).not.toBe('none');
  });

  it.each(['light', 'dark'])('is accessible with colours for its rows, %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    onTestFinished(() => document.documentElement.removeAttribute('data-bs-theme'));
    await Page.open(Host, (host) => host.appearance.set('elevated'));
    await expectAccessible();
  });
});
