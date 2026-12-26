import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { Page } from '../../../testing/dom';
import { BsCell, BsCellEdit, BsColumn, BsDataGrid, BsEditCell } from './public-api';

interface Crate {
  id: number;
  what: string;
  weight: number | null;
  day: string | null;
  wood: string;
  isDry: boolean;
  stars: number;
  tags: string[];
}

@Component({
  imports: [BsCell, BsColumn, BsDataGrid, BsEditCell],
  template: `
    <h1>Cargo</h1>
    <div [dir]="dir()">
      <bs-data-grid
        aria-label="Cargo"
        [data]="data()"
        [rowId]="byId"
        [pageSize]="2"
        (cellEdit)="onEdit($event)"
      >
        <ng-container bsColumn="what" header="What" sortable editable />
        <ng-container bsColumn="weight" header="Weight" type="number" [editable]="isLight" />
        <ng-container bsColumn="day" header="Day" type="date" editable />
        <ng-container
          bsColumn="wood"
          header="Wood"
          type="select"
          [filterOptions]="woods"
          editable
        />
        <ng-container bsColumn="isDry" header="Dry" type="boolean" editable />
        <ng-container bsColumn="stars" header="Stars" type="number" editable>
          <ng-template [bsCell]="data()" let-value="value">{{ value }} stars</ng-template>
          <ng-template [bsEditCell]="data()" let-crate let-commit="commit" let-cancel="cancel">
            <button type="button" (click)="commit(crate.stars + 1)">More</button>
            <button type="button" (click)="cancel()">Leave</button>
          </ng-template>
        </ng-container>
        <ng-container
          bsColumn="tags"
          header="Tags"
          type="multiselect"
          [filterOptions]="tags"
          editable
        />
      </bs-data-grid>
    </div>
    <button type="button">After</button>
  `,
})
class Host {
  readonly data = signal<Crate[]>([
    {
      id: 1,
      what: 'Oak',
      weight: 20,
      day: '2026-12-03',
      wood: 'h',
      isDry: true,
      stars: 3,
      tags: ['w', 'd'],
    },
    { id: 2, what: 'Pine', weight: 900, day: null, wood: 's', isDry: false, stars: 1, tags: [] },
    { id: 3, what: 'Birch', weight: null, day: null, wood: 'h', isDry: true, stars: 5, tags: [] },
  ]);
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly edits: BsCellEdit<Crate>[] = [];
  /** Whether the app takes what someone writes. */
  isSaving = true;
  readonly byId = (crate: Crate) => crate.id;
  readonly isLight = (crate: Crate) => (crate.weight ?? 0) < 500;
  readonly woods = [
    { value: 'h', label: 'Hard' },
    { value: 's', label: 'Soft' },
  ];

  readonly tags = [
    { value: 'w', label: 'Wet' },
    { value: 'd', label: 'Dear' },
    { value: 'o', label: 'Old' },
  ];

  onEdit(edit: BsCellEdit<Crate>): void {
    this.edits.push(edit);
    if (!this.isSaving) return;
    this.data.update((all) =>
      all.map((one) => (one.id === edit.row.id ? { ...one, [edit.field]: edit.value } : one)),
    );
  }
}

const cell = (row: number, column: number) =>
  document.querySelectorAll<HTMLTableRowElement>('tr[data-row]')[row].cells[column];
const button = (row: number, column: number) =>
  cell(row, column).querySelector<HTMLButtonElement>('button.edit')!;
const field = () => document.querySelector<HTMLInputElement>('bs-grid-editor input')!;
const textOf = (row: number, column: number) => cell(row, column).textContent!.trim();

async function edit(page: Page<Host>, row: number, column: number, text: string) {
  button(row, column).focus();
  await page.press('{Enter}');
  await userEvent.fill(field(), text);
  await page.settle();
}

describe('editing cells of bs-data-grid', () => {
  it.each(['ltr', 'rtl'] as const)('writes with Enter and tells the app, %s', async (dir) => {
    const page = await Page.open(Host);
    page.host.dir.set(dir);
    await page.settle();
    button(0, 0).focus();
    await page.press('{Enter}');
    expect(document.activeElement).toBe(field());
    expect(field().value).toBe('Oak');
    expect(field().getAttribute('aria-label')).toBe('What');
    await expectAccessible();
    await userEvent.fill(field(), 'Ash');
    await page.press('{Enter}');
    const { row, field: name, value, previous } = page.host.edits[0];
    expect([row.id, name, value, previous]).toEqual([1, 'what', 'Ash', 'Oak']);
    expect(textOf(0, 0)).toBe('Ash');
    expect(document.activeElement).toBe(button(0, 0));
    // And on with the arrows.
    await page.press(dir === 'ltr' ? '{ArrowRight}' : '{ArrowLeft}');
    expect(document.activeElement).toBe(button(0, 1));
    await expectAccessible();
  });

  it('opens with a click and with F2, and Escape leaves everything as it was', async () => {
    const page = await Page.open(Host);
    await userEvent.click(button(1, 0));
    await page.settle();
    await userEvent.fill(field(), 'Fir');
    await page.press('{Escape}');
    expect(document.activeElement).toBe(button(1, 0));
    expect(textOf(1, 0)).toBe('Pine');
    await page.press('{F2}');
    expect(field().value).toBe('Pine');
    // The same again is no edit.
    await page.press('{Enter}');
    expect(page.host.edits).toEqual([]);
    expect(document.activeElement).toBe(button(1, 0));
  });

  it('keeps what is not written yet when the focus goes elsewhere', async () => {
    const page = await Page.open(Host);
    await edit(page, 0, 0, 'Ash');
    document.querySelector<HTMLElement>('h1 ~ button')!.focus();
    await page.settle();
    expect(page.host.edits).toEqual([]);
    expect(field().value).toBe('Ash');
    await userEvent.click(document.querySelector('bs-grid-editor [aria-label="Save"]')!);
    await page.settle();
    expect(page.host.edits.map(({ value }) => value)).toEqual(['Ash']);
  });

  it('shows the new value until the app has it, and takes it back', async () => {
    const page = await Page.open(Host);
    page.host.isSaving = false;
    const before = page.host.data();
    await edit(page, 0, 0, 'Ash');
    await page.press('{Enter}');
    expect(textOf(0, 0)).toBe('Ash');
    expect(page.host.data()).toBe(before);
    expect(before[0].what).toBe('Oak');
    page.host.edits[0].revert();
    await page.settle();
    expect(textOf(0, 0)).toBe('Oak');

    // What the app has wins.
    await edit(page, 0, 0, 'Ash');
    await page.press('{Enter}');
    page.host.data.update(([first, ...others]) => [{ ...first, what: 'Elm' }, ...others]);
    await page.settle();
    expect(textOf(0, 0)).toBe('Elm');
  });

  it('has a field for each type', async () => {
    const page = await Page.open(Host);
    await edit(page, 0, 1, '25.5');
    await page.press('{Enter}');
    await edit(page, 0, 2, '2026/12/24');
    await page.press('{Enter}');
    button(0, 3).focus();
    await page.press('{Enter}');
    await page.press('{Enter}');
    await page.press('{ArrowDown}');
    await page.press('{Enter}');
    expect(document.activeElement).toBe(button(0, 3));
    button(0, 4).focus();
    await page.press('{Enter}');
    await page.press('{Enter}');
    await page.press('{ArrowDown}');
    await page.press('{Enter}');
    expect(page.host.data()[0]).toMatchObject({
      weight: 25.5,
      day: '2026-12-24',
      wood: 's',
      isDry: false,
    });
    expect([1, 2, 3, 4].map((column) => textOf(0, column))).toEqual([
      '25.5',
      '2026/12/24',
      'Soft',
      'No',
    ]);
  });

  it('asks the app which cells can be edited, and names those that are empty', async () => {
    await Page.open(Host);
    expect(button(0, 1)).not.toBeNull();
    expect(button(1, 1)).toBeNull();
    expect(textOf(1, 1)).toBe('900');
    expect(button(1, 2).getAttribute('aria-label')).toBe('Day, empty');
    await expectAccessible();
  });

  it('takes an editor of the app', async () => {
    const page = await Page.open(Host);
    button(0, 5).focus();
    await page.press('{Enter}');
    expect(document.activeElement!.textContent).toBe('More');
    await page.press('{Enter}');
    expect(textOf(0, 5)).toBe('4 stars');
    expect(document.activeElement).toBe(button(0, 5));
    await page.press('{Enter}');
    await page.press('{Escape}');
    expect(document.activeElement).toBe(button(0, 5));
    expect(page.host.edits).toHaveLength(1);
  });

  it('follows a row that sorting moves, and forgets what was open on another page', async () => {
    const page = await Page.open(Host);
    await userEvent.click(document.querySelector('.sort')!);
    await page.settle();
    expect([textOf(0, 0), textOf(1, 0)]).toEqual(['Birch', 'Oak']);
    await edit(page, 1, 0, 'Ash');
    await page.press('{Enter}');
    expect(textOf(0, 0)).toBe('Ash');
    expect(document.activeElement).toBe(button(0, 0));

    await page.press('{Enter}');
    page.host.data.update((all) => all.filter(({ id }) => id !== 1));
    await page.settle();
    expect(document.querySelector('bs-grid-editor')).toBeNull();
  });

  it('does not take a text that is no date for an empty field', async () => {
    const page = await Page.open(Host);
    await edit(page, 0, 2, '2026/13/45');
    expect(field().ariaInvalid).toBeNull();
    await page.press('{Enter}');
    expect(page.host.edits).toEqual([]);
    expect(field().value).toBe('2026/13/45');
    expect(field().ariaInvalid).toBe('true');
    await expectAccessible();
    await userEvent.click(document.querySelector('bs-grid-editor [aria-label="Save"]')!);
    await page.settle();
    expect(page.host.edits).toEqual([]);
    expect(document.activeElement).toBe(field());
    await userEvent.fill(field(), '2026/12/24');
    await page.press('{Enter}');
    expect(page.host.edits.map(({ value }) => value)).toEqual(['2026-12-24']);
    // An empty field is what someone wants.
    await edit(page, 0, 2, '');
    await page.press('{Enter}');
    expect(page.host.data()[0].day).toBeNull();
  });

  it('edits several choices as several', async () => {
    const page = await Page.open(Host);
    expect(textOf(0, 6)).toBe('Wet, Dear');
    expect(button(1, 6).getAttribute('aria-label')).toBe('Tags, empty');
    button(0, 6).focus();
    await page.press('{Enter}');
    await page.press('{ArrowDown}');
    const options = [...document.querySelectorAll<HTMLElement>('[role=option]')];
    await userEvent.click(options.find((one) => one.textContent!.includes('Old'))!);
    await page.settle();
    expect(page.host.edits).toEqual([]);
    await userEvent.click(document.querySelector('bs-grid-editor [aria-label="Save"]')!);
    await page.settle();
    expect(page.host.data()[0].tags).toEqual(['w', 'd', 'o']);
    expect(textOf(0, 6)).toBe('Wet, Dear, Old');
  });

  it('leaves Enter to those who write with an input method', async () => {
    const page = await Page.open(Host);
    await edit(page, 0, 0, 'Ash');
    field().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }),
    );
    await page.settle();
    expect(page.host.edits).toEqual([]);
    expect(field().value).toBe('Ash');
  });
});
