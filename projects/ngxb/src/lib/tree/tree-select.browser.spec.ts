import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { page as browser } from 'vitest/browser';
import { BsForm, BsFormField } from '@whiteink/ngxb/form';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsTreeNode, BsTreeSelect } from './public-api';

interface Unit {
  id: number;
  name: string;
  units?: Unit[];
}

const UNITS: Unit[] = [
  {
    id: 1,
    name: 'Harbour',
    units: [
      { id: 2, name: 'Cranes', units: [{ id: 3, name: 'Crane north' }] },
      { id: 4, name: 'Pilots' },
    ],
  },
  { id: 5, name: 'Closed office', units: [{ id: 6, name: 'Archive' }] },
  { id: 7, name: 'Finance' },
];

@Component({
  imports: [BsTreeSelect],
  template: `
    <h1>Text</h1>
    <button id="before" class="btn-solid theme-secondary">Before</button>
    <div [dir]="dir()" style="max-inline-size: 20rem">
      <label for="unit" class="form-label">Unit</label>
      <bs-tree-select
        inputId="unit"
        placeholder="Choose a unit"
        [nodes]="nodes()"
        [nodeLabel]="name"
        [nodeValue]="id"
        [nodeChildren]="units"
        [nodeDisabled]="isClosed"
        [multiple]="multiple()"
        [search]="search()"
        [clearable]="clearable()"
        [maxChips]="maxChips()"
        [disabled]="disabled()"
        [sheetOnMobile]="sheet()"
        [valueLabel]="valueLabel()"
        [(value)]="value"
        [(expanded)]="expanded"
        (valueChange)="log.push($event)"
      />
    </div>
    <button id="after" class="btn-solid theme-secondary">After</button>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly nodes = signal(UNITS);
  readonly multiple = signal(false);
  readonly search = signal(false);
  readonly clearable = signal(false);
  readonly disabled = signal(false);
  readonly sheet = signal(false);
  readonly maxChips = signal<number | undefined>(undefined);
  readonly valueLabel = signal<((value: number) => string) | undefined>(undefined);
  readonly value = signal<number | readonly number[] | null>(null);
  readonly expanded = signal<readonly number[]>([]);
  readonly log: unknown[] = [];
  readonly id = ({ id }: Unit) => id;
  readonly name = ({ name }: Unit) => name;
  readonly units = ({ units }: Unit) => units;
  readonly isClosed = ({ id }: Unit) => id === 5;
}

const control = () => el('#unit');
const menu = () => el('.menu');
const isOpen = () => menu().matches(':popover-open.show');
const items = () =>
  [...document.querySelectorAll<HTMLElement>('[role=treeitem]')].map((one) =>
    one.textContent!.trim(),
  );
const item = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[role=treeitem]')].find(
    (one) => one.textContent!.trim() === name,
  )!;
const focused = () => document.activeElement!.textContent!.trim();
const status = () => el('bs-tree-select > [role=status]').textContent!.trim();
const chips = () => [...document.querySelectorAll('.chip')].map((one) => one.textContent!.trim());

describe('bs-tree-select', () => {
  afterEach(() => browser.viewport(900, 700));
  beforeEach(() => browser.viewport(900, 700));

  it('chooses one and closes', async () => {
    const page = await Page.open(Host);
    expect(control().textContent!.trim()).toBe('Choose a unit');
    expect(control().getAttribute('aria-expanded')).toBe('false');
    expect(control().getAttribute('aria-haspopup')).toBe('tree');
    await page.click(control());
    expect(isOpen()).toBe(true);
    expect(el('[role=tree]').id).toBe(control().getAttribute('aria-controls'));
    expect(el('[role=tree]').ariaLabel).toBe('Unit');
    expect(items()).toEqual(['Harbour', 'Closed office', 'Finance']);
    await page.click(item('Finance'));
    expect(page.host.value()).toBe(7);
    expect(control().textContent!.trim()).toBe('Finance');
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(control());
    expect(page.host.log).toEqual([7]);
  });

  it('opens a node with its arrow, and stays', async () => {
    const page = await Page.open(Host);
    await page.click(control());
    await page.click(item('Harbour').querySelector<HTMLElement>('.toggle')!);
    expect(items()).toEqual(['Harbour', 'Cranes', 'Pilots', 'Closed office', 'Finance']);
    expect(page.host.expanded()).toEqual([1]);
    expect(isOpen()).toBe(true);
    expect(page.host.value()).toBe(null);
  });

  it('opens at what is chosen, however deep that is', async () => {
    const page = await Page.open(Host, (host) => host.value.set(3));
    expect(control().textContent!.trim()).toBe('Crane north');
    await page.click(control());
    await vi.waitFor(() => expect(focused()).toBe('Crane north'));
    expect(page.host.expanded()).toEqual([1, 2]);
    // Again the same one.
    await page.press('{Enter}');
    expect(isOpen()).toBe(false);
    expect(page.host.value()).toBe(3);
    expect(page.host.log).toEqual([]);
  });

  it.each([
    ['ltr', '{ArrowRight}'],
    ['rtl', '{ArrowLeft}'],
  ] as const)('works with the keyboard, %s', async (dir, deeper) => {
    const page = await Page.open(Host, (host) => host.dir.set(dir));
    el('#before').focus();
    await page.press('{Tab}');
    expect(document.activeElement).toBe(control());
    await page.press('{ArrowDown}');
    await vi.waitFor(() => expect(focused()).toBe('Harbour'));
    await page.press(deeper);
    await page.press(deeper);
    expect(focused()).toBe('Cranes');
    expect(page.host.value()).toBe(null);
    await page.press('{ArrowDown}');
    await page.press('{Enter}');
    expect(page.host.value()).toBe(4);
    expect(document.activeElement).toBe(control());

    await page.press('{Enter}');
    await vi.waitFor(() => expect(focused()).toBe('Pilots'));
    await page.press('{Escape}');
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(control());
    expect(page.host.value()).toBe(4);

    await page.press('{ArrowDown}');
    await vi.waitFor(() => expect(focused()).toBe('Pilots'));
    await page.press('{Tab}');
    expect(isOpen()).toBe(false);
    expect(document.activeElement!.id).toBe('after');
  });

  it('closes with a press outside, and on the button', async () => {
    const page = await Page.open(Host);
    await page.click(control());
    await page.click(control());
    expect(isOpen()).toBe(false);
    await page.click(control());
    await page.click('#before');
    expect(isOpen()).toBe(false);
  });

  it('chooses several, and shows them as chips', async () => {
    const page = await Page.open(Host, (host) => {
      host.multiple.set(true);
      host.value.set([7]);
      host.expanded.set([1]);
    });
    expect(chips()).toEqual(['Finance']);
    await page.click(control());
    await page.click(item('Pilots'));
    await page.click(item('Harbour'));
    expect(isOpen()).toBe(true);
    expect(page.host.value()).toEqual([7, 4, 1]);
    expect(chips()).toEqual(['Finance', 'Pilots', 'Harbour']);
    expect(el('[role=tree]').getAttribute('aria-multiselectable')).toBe('true');
    expect(item('Pilots').querySelector('input')!.checked).toBe(true);
    await page.click(item('Finance'));
    expect(page.host.value()).toEqual([4, 1]);
    await page.press('{Escape}');

    await page.click('.chip-dismiss');
    expect(page.host.value()).toEqual([1]);
    expect(status()).toBe('Pilots removed');
    expect(document.activeElement!.ariaLabel).toBe('Remove Harbour');
    await page.press('{Enter}');
    expect(page.host.value()).toEqual([]);
    expect(document.activeElement).toBe(control());
    expect(isOpen()).toBe(false);
  });

  it('counts the chips that find no room', async () => {
    await Page.open(Host, (host) => {
      host.multiple.set(true);
      host.maxChips.set(1);
      host.value.set([7, 4, 1]);
    });
    expect(chips()).toEqual(['Finance', '+2 more']);
    expect(control().textContent!.trim()).toBe('Finance, Pilots, Harbour');
  });

  it('takes the value away, but not a fixed one', async () => {
    const page = await Page.open(Host, (host) => {
      host.clearable.set(true);
      host.multiple.set(true);
      host.value.set([7, 5]);
    });
    await page.click('.btn-close');
    expect(page.host.value()).toEqual([5]);
    expect(document.querySelector('.btn-close')).toBeNull();
    expect(document.activeElement).toBe(control());
    page.host.multiple.set(false);
    page.host.value.set(7);
    await page.settle();
    await page.click('.btn-close');
    expect(page.host.value()).toBe(null);
  });

  it('finds nodes with those around them, and keeps what was open', async () => {
    const page = await Page.open(Host, (host) => host.search.set(true));
    expect(control().getAttribute('aria-haspopup')).toBe('dialog');
    await page.click(control());
    expect(menu().getAttribute('role')).toBe('dialog');
    const field = el<HTMLInputElement>('.combobox-search-input');
    await vi.waitFor(() => expect(document.activeElement).toBe(field));
    await page.press('north');
    expect(items()).toEqual(['Harbour', 'Cranes', 'Crane north']);
    expect(page.host.expanded()).toEqual([]);
    await page.press('{ArrowDown}');
    expect(focused()).toBe('Harbour');
    await page.press('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(field);
    await page.press('zzz');
    expect(items()).toEqual([]);
    expect(status()).toBe('No results');
    await page.press('{Backspace}{Backspace}{Backspace}north');
    await page.click(item('Crane north'));
    expect(page.host.value()).toBe(3);

    // With what is below a node that matches.
    await page.click(control());
    await vi.waitFor(() => expect(document.activeElement!.className).toContain('search-input'));
    expect(el<HTMLInputElement>('.combobox-search-input').value).toBe('');
    await page.press('harb');
    expect(items()).toEqual(['Harbour']);
    await page.click(item('Harbour').querySelector<HTMLElement>('.toggle')!);
    expect(items()).toEqual(['Harbour', 'Cranes', 'Pilots']);
  });

  it('is off while disabled', async () => {
    const page = await Page.open(Host, (host) => {
      host.disabled.set(true);
      host.clearable.set(true);
      host.value.set(7);
    });
    control().click();
    await page.settle();
    expect(isOpen()).toBe(false);
    expect(document.querySelector('.btn-close')).toBeNull();
  });

  it('says a value whose node is not there', async () => {
    const page = await Page.open(Host, (host) => {
      host.valueLabel.set((id) => `Unit ${id}`);
      host.value.set(99);
    });
    expect(control().textContent!.trim()).toBe('Unit 99');
    page.host.value.set(4);
    await page.settle();
    expect(control().textContent!.trim()).toBe('Pilots');
  });

  it('is a sheet on a small window', async () => {
    await browser.viewport(375, 700);
    const page = await Page.open(Host, (host) => host.sheet.set(true));
    await page.click(control());
    expect(menu().classList).toContain('bs-sheet');
    await page.click(item('Finance'));
    expect(page.host.value()).toBe(7);
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    const page = await Page.open(Host, (host) => {
      host.multiple.set(true);
      host.search.set(true);
      host.clearable.set(true);
      host.value.set([7, 4]);
    });
    await expectAccessible();
    // Not with a click: where the button of a chip lies depends on the font.
    control().focus();
    await page.press('{ArrowDown}');
    expect(control().getAttribute('aria-expanded')).toBe('true');
    await expectAccessible();
    page.host.multiple.set(false);
    page.host.search.set(false);
    page.host.value.set(4);
    await page.settle();
    await expectAccessible();
    document.documentElement.removeAttribute('data-bs-theme');
  });
});

@Component({
  imports: [BsTreeNode, BsTreeSelect, ReactiveFormsModule],
  template: `
    <bs-tree-select
      aria-label="Month"
      [nodes]="years"
      [loadChildren]="load"
      [hasChildren]="isYear"
      [formControl]="month"
    >
      <ng-template [bsTreeNode]="years" let-node let-level="level">
        <b>{{ node }}</b> {{ level }}
      </ng-template>
    </bs-tree-select>
    <button id="after">After</button>
  `,
})
class LazyHost {
  readonly month = new FormControl<string | null>(null);
  readonly years = ['2025', '2026'];
  readonly isYear = (node: string) => node.length === 4;
  readonly calls: string[] = [];
  readonly load = async (year: string) => {
    this.calls.push(year);
    return [`${year}-01`, `${year}-02`];
  };
}

describe('bs-tree-select in a form', () => {
  it('loads nodes once, and writes to the control', async () => {
    const page = await Page.open(LazyHost);
    const control = () => el('[role=combobox]');
    await page.click(control());
    expect(el('b').textContent).toBe('2025');
    await page.click(item('2025 1').querySelector<HTMLElement>('.toggle')!);
    await vi.waitFor(() => expect(items()).toContain('2025-02 2'));
    await page.click(item('2025-02 2'));
    expect(page.host.month.value).toBe('2025-02');
    expect(page.host.month.touched).toBe(false);
    await page.click(control());
    await vi.waitFor(() => expect(items()).toContain('2025-02 2'));
    expect(page.host.calls).toEqual(['2025']);
    await page.press('{Escape}');
    await page.click('#after');
    expect(page.host.month.touched).toBe(true);
    page.host.month.disable();
    await page.settle();
    expect((control() as HTMLButtonElement).disabled).toBe(true);
    page.host.month.reset();
    await page.settle();
    expect(control().textContent!.trim()).toBe('');
  });

  it('says in a bs-form-field what is wrong', async () => {
    const page = await Page.open(FieldHost);
    const control = () => el('[role=combobox]');
    await page.click('[type=submit]');
    expect(document.activeElement).toBe(control());
    expect(control().getAttribute('aria-invalid')).toBe('true');
    expect(control().classList).toContain('is-invalid');
    expect(document.getElementById(control().getAttribute('aria-describedby')!)!.textContent).toBe(
      'Choose a unit.',
    );
    await expectAccessible();
    await page.click('label');
    await page.press('{ArrowDown}');
    expect(el('[role=tree]').ariaLabel).toBe('Unit');
    await page.click(item('b'));
    expect(page.host.form.value.unit).toBe('b');
    expect(control().getAttribute('aria-invalid')).toBeNull();
  });
});

@Component({
  imports: [BsForm, BsFormField, BsTreeSelect, ReactiveFormsModule],
  template: `
    <form bsForm [formGroup]="form">
      <bs-form-field label="Unit" [messages]="{ required: 'Choose a unit.' }">
        <bs-tree-select [nodes]="['a', 'b']" formControlName="unit" />
      </bs-form-field>
      <button type="submit" class="btn-solid theme-secondary">Send</button>
    </form>
  `,
})
class FieldHost {
  readonly form = new FormGroup({
    unit: new FormControl<string | null>(null, Validators.required),
  });
}
