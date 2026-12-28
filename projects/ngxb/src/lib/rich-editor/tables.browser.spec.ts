import { Component, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { page as browser } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, enter, Page } from '../../../testing/dom';
import { BsRichEditor, BsRichEditorTableAction } from './public-api';

@Component({
  imports: [BsRichEditor, ReactiveFormsModule],
  template: `
    <div style="width: 900px" [dir]="page()">
      <button id="before">before</button>
      <bs-rich-editor aria-label="Text" inputId="text" [formControl]="control" />
      <button id="after">after</button>
    </div>
  `,
})
class Host {
  readonly control = new FormControl('');
  readonly page = signal<'ltr' | 'rtl'>('ltr');
  readonly editor = viewChild.required(BsRichEditor);
}

const text = () => el('#text');
const button = () => el('[role="toolbar"] button[aria-label="Table"]');
/** The letters of each row, `*` for a header, and `2x3` for a cell of two columns and three rows. */
const table = () =>
  [...text().querySelectorAll('tr')].map((row) =>
    [...row.cells]
      .map((cell) => {
        const span = cell.colSpan * cell.rowSpan > 1 ? `${cell.colSpan}x${cell.rowSpan}` : '';
        return cell.textContent + span + (cell.tagName === 'TH' ? '*' : '');
      })
      .join('|'),
  );
const settle = async (page: Page<Host>) => {
  // Firefox tells of a selection only later.
  await new Promise((resolve) => setTimeout(resolve, 30));
  await page.settle();
};
/** Puts the caret into a cell, behind its letters if nothing else is said. */
async function put(page: Page<Host>, letters: string, at = letters.length): Promise<void> {
  await enter(text());
  const cell = [...text().querySelectorAll('td, th')].find((it) => it.textContent === letters)!;
  getSelection()!.collapse(cell.querySelector('p')!.firstChild, at);
  await settle(page);
}
const cellAtCaret = () => {
  const { anchorNode } = getSelection()!;
  const element = anchorNode instanceof Element ? anchorNode : anchorNode!.parentElement!;
  return element.closest('td, th')?.textContent;
};
const TABLE = (dir = 'ltr', letters = ['a', 'b', 'c', 'd']) => {
  const [a, b, c, d] = letters;
  return (
    `<div class="table-responsive"><table dir="${dir}" class="table"><tbody>` +
    `<tr><th dir="auto" scope="col">${a}</th><th dir="auto" scope="col">${b}</th></tr>` +
    `<tr><td dir="auto">${c}</td><td dir="auto">${d}</td></tr></tbody></table></div>`
  );
};
async function open(value = TABLE(), dir: 'ltr' | 'rtl' = 'ltr') {
  const page = await Page.open(Host, (host) => {
    host.control.setValue(value);
    host.page.set(dir);
  });
  const run = async (action: BsRichEditorTableAction) => {
    page.host.editor().run('table', action);
    await settle(page);
  };
  return { page, run, control: page.host.control, editor: page.host.editor() };
}

describe('Tables of BsRichEditor', () => {
  it('makes one of the size that somebody picks, with headers', async () => {
    const { page, control } = await open('');
    await page.click('[role="toolbar"] button[aria-label="Table"]');
    const [rows, columns] = document.querySelectorAll<HTMLInputElement>('bs-table-picker input');
    await expect.poll(() => document.activeElement).toBe(rows);
    await expectAccessible();
    await browser.elementLocator(rows).fill('2');
    await browser.elementLocator(columns).fill('3');
    await page.press('{Enter}');
    await settle(page);
    expect(table()).toEqual(['*|*|*', '||']);
    // The caret is in the first cell, and there is a line behind the table.
    await page.press('a{Tab}b');
    expect(table()).toEqual(['a*|b*|*', '||']);
    expect(text().lastElementChild!.tagName).toBe('P');
    expect(control.value).toMatch(/^<div class="table-responsive"><table dir="ltr" class="table">/);
    expect(control.value).toContain('<th dir="auto" scope="col">a</th>');
    expect(document.body.textContent).toContain('2 rows, 3 columns');
  });

  it('goes the way of the text around it', async () => {
    const { page, editor } = await open('<p dir="auto">سلام</p>');
    await enter(text());
    getSelection()!.selectAllChildren(text().querySelector('p')!);
    getSelection()!.collapseToEnd();
    await settle(page);
    editor.run('table', '2x2');
    await settle(page);
    expect(text().querySelector('table')!.dir).toBe('rtl');
    // An empty cell begins on that side, too.
    expect(getComputedStyle(text().querySelector('th')!).direction).toBe('rtl');
    expect(editor.can('table', '2x2')).toBe(false);
  });

  it('adds and deletes rows and columns', async () => {
    const { page, run, editor } = await open();
    await put(page, 'c');
    await run('rowAfter');
    await run('columnBefore');
    expect(table()).toEqual(['*|a*|b*', '|c|d', '||']);
    expect(document.body.textContent).toContain('3 rows, 3 columns');
    await run('rowBefore');
    await run('columnAfter');
    expect(table()).toEqual(['*|a*|*|b*', '|||', '|c||d', '|||']);
    await run('deleteRow');
    await run('deleteColumn');
    expect(table()).toEqual(['a*|*|b*', '||', '||']);
    editor.run('undo');
    await settle(page);
    expect(table()).toEqual(['*|a*|*|b*', '|||', '|||']);
    await run('deleteTable');
    expect(text().querySelector('table')).toBeNull();
    expect(document.activeElement).toBe(text());
  });

  it('merges cells that the keyboard has selected, and splits them again', async () => {
    const { page, run, editor, control } = await open();
    await put(page, 'c');
    expect(editor.can('table', 'merge')).toBe(false);
    await page.press('{Shift>}{ArrowRight}{/Shift}');
    expect(text().querySelectorAll('.selectedCell')).toHaveLength(2);
    await expectAccessible();
    await run('merge');
    expect(table()).toEqual(['a*|b*', 'cd2x1']);
    expect(control.value).toContain('<td colspan="2" dir="auto"><p>c</p><p>d</p></td>');
    // The value comes back as it is.
    const { value } = control;
    control.setValue('');
    control.setValue(value);
    await settle(page);
    expect(table()).toEqual(['a*|b*', 'cd2x1']);
    await page.press('x');
    expect(table()).toEqual(['a*|b*', 'cdx2x1']);
    expect(editor.can('table', 'split')).toBe(true);
    await run('split');
    expect(text().querySelectorAll('td')).toHaveLength(2);
    expect(editor.can('table', 'split')).toBe(false);
  });

  it('has headers on top, beside or not at all', async () => {
    const { page, run, control } = await open();
    await put(page, 'c');
    await run('headerColumn');
    expect(table()).toEqual(['a*|b*', 'c*|d']);
    expect(control.value).toContain('<th dir="auto" scope="row">c</th>');
    await run('headerRow');
    expect(table()).toEqual(['a*|b', 'c*|d']);
    await run('headerColumn');
    expect(table()).toEqual(['a|b', 'c|d']);
  });

  it('gives a cell a direction and a side, and the table a direction', async () => {
    const { page, run, editor, control } = await open();
    await put(page, 'c');
    editor.run('dirRtl');
    editor.run('alignCenter');
    await settle(page);
    expect(control.value).toContain('<td dir="rtl" class="text-center">c</td>');
    await run('rtl');
    expect(control.value).toContain('<table dir="rtl" class="table">');
    await run('ltr');
    expect(control.value).toContain('<table dir="ltr" class="table">');
  });

  it('moves with Tab, adds a row at the end, and lets people leave', async () => {
    const { page } = await open();
    await put(page, 'a');
    await page.press('{Tab}');
    expect(cellAtCaret()).toBe('b');
    await page.press('{Shift>}{Tab}{/Shift}{Shift>}{Tab}{/Shift}');
    expect(cellAtCaret()).toBe('a');
    await page.press('{Tab}{Tab}{Tab}{Tab}e');
    expect(table()).toEqual(['a*|b*', 'c|d', 'e|']);
    await page.press('{Escape}{Tab}');
    expect(document.activeElement!.id).toBe('after');
  });

  it.each([
    ['ltr', ['a', 'b', 'c', 'd']],
    ['ltr', ['آ', 'ب', 'پ', 'ت']],
    ['rtl', ['آ', 'ب', 'پ', 'ت']],
    ['rtl', ['a', 'b', 'c', 'd']],
  ] as const)('moves where the arrow points, in a table %s with %s', async (dir, letters) => {
    // Just after the focus, ProseMirror undoes a move to the beginning of the document.
    const { page } = await open('<p dir="ltr">x</p>' + TABLE(dir, [...letters]));
    const [a, b, c] = letters;
    const [on, back] = dir === 'rtl' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
    const move = async (key: string) => {
      const from = cellAtCaret();
      // One letter is at most two steps wide.
      for (let i = 0; i < 2 && cellAtCaret() === from; i++) {
        await page.press(`{${key}}`);
        await settle(page);
      }
    };
    await put(page, a);
    await move(on);
    expect(cellAtCaret()).toBe(b);
    await move(back);
    expect(cellAtCaret()).toBe(a);
    await page.press('{ArrowDown}');
    expect(cellAtCaret()).toBe(c);
    const select = async (key: string, count: number) => {
      const selected = () => text().querySelectorAll('.selectedCell').length;
      for (let i = 0; i < 3 && selected() !== count; i++)
        await page.press(`{Shift>}{${key}}{/Shift}`);
      expect(selected()).toBe(count);
    };
    // At the edge on that side. Before it, Firefox on Linux selects backwards with the left arrow, in
    // Persian too, and on Windows to the left.
    await put(page, c, (dir === 'rtl') === c > 'z' ? 1 : 0);
    await select(on, 2);
    await select('ArrowUp', 4);
    await select(back, 2);
    await page.press('{Delete}');
    expect(table()).toEqual(['*|' + b + '*', '|' + letters[3]]);
  });

  it('gives a line before and behind', async () => {
    const { page, run, control } = await open();
    await put(page, 'a');
    await run('lineBefore');
    await page.press('x');
    expect(control.value).toMatch(/^<p dir="auto">x<\/p><div/);
    await put(page, 'd');
    await run('lineAfter');
    await page.press('y');
    expect(control.value).toMatch(/<\/div><p dir="auto">y<\/p>$/);
  });

  it('offers what can be done with a table in a menu', async () => {
    const { page } = await open();
    await put(page, 'a');
    expect(button().classList).toContain('active');
    await page.click('[role="toolbar"] button[aria-label="Table"]');
    const item = (name: string) =>
      [...document.querySelectorAll<HTMLButtonElement>('.menu:popover-open button')].find(
        (it) => it.textContent!.trim() === name,
      )!;
    expect(item('Merge the cells').disabled).toBe(true);
    await expectAccessible();
    item('Row after').click();
    await settle(page);
    expect(table()).toHaveLength(3);
    await page.click('[role="toolbar"] button[aria-label="Table"]');
    item('Delete the table').click();
    await settle(page);
    expect(text().querySelector('table')).toBeNull();
    expect(document.activeElement).toBe(text());
    expect(button().classList).not.toContain('active');
  });

  it('does not tear a table when Enter is pressed on selected cells', async () => {
    const { page } = await open();
    await put(page, 'c');
    await page.press('{Shift>}{ArrowRight}{/Shift}{Enter}');
    expect(table()).toEqual(['a*|b*', 'c|d']);
  });
});
