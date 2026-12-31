import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { userEvent } from 'vitest/browser';
import { BsForm, BsFormField } from '@whiteink/ngxb/form';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsFilterBuilder, BsFilterField, BsFilterGroup, BsFilterValue } from './public-api';

const FIELDS: BsFilterField[] = [
  { name: 'name', label: 'Name', type: 'text' },
  { name: 'tons', label: 'Tons', type: 'number' },
  { name: 'day', label: 'Day', type: 'date' },
  { name: 'open', label: 'Open', type: 'boolean' },
  {
    name: 'port',
    label: 'Port',
    type: 'select',
    options: [
      { value: 1, label: 'Hamburg' },
      { value: 2, label: 'Shiraz' },
    ],
  },
  { name: 'note', label: 'Note', type: 'text', operators: ['eq', 'empty'] },
  { name: 'stars', label: 'Stars', type: 'number' },
];

const ALL: BsFilterGroup = {
  logic: 'or',
  rules: [
    { field: 'name', op: 'eq', value: 'fram' },
    { field: 'day', op: 'eq', value: '2026-12-31' },
    { field: 'tons', op: 'lt', value: 5 },
  ],
};
const NONE: BsFilterGroup = { logic: 'and', rules: [] };

@Component({
  imports: [BsFilterBuilder, BsFilterValue],
  template: `
    <h1>Text</h1>
    <div [dir]="dir()" [style.inline-size]="width()">
      <bs-filter-builder
        aria-label="Filter"
        [fields]="fields()"
        [maxDepth]="maxDepth()"
        [disabled]="disabled()"
        [(value)]="value"
      >
        <ng-template
          bsFilterValue="stars"
          let-rule
          let-field="field"
          let-set="set"
          let-off="disabled"
        >
          <button type="button" id="own" (click)="set(5)">
            {{ field.label }} {{ rule.value }}{{ off ? ' off' : '' }}
          </button>
        </ng-template>
      </bs-filter-builder>
    </div>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly width = signal('45rem');
  readonly fields = signal(FIELDS);
  readonly maxDepth = signal(3);
  readonly disabled = signal(false);
  readonly value = signal<BsFilterGroup>(NONE);
}

const button = (name: string, nth = 0) =>
  [...document.querySelectorAll<HTMLButtonElement>('button')].filter(
    (one) => (one.ariaLabel ?? one.textContent!.trim()) === name,
  )[nth];
const control = <E extends HTMLElement = HTMLInputElement>(name: string, nth = 0) =>
  document.querySelectorAll<E>(`[aria-label="${name}"]`)[nth];
const option = (text: string) =>
  [...document.querySelectorAll<HTMLElement>('[role=option]')].find(
    (one) => one.textContent!.trim() === text,
  )!;
const names = () =>
  [...document.querySelectorAll('[role=group]')].map((one) => one.getAttribute('aria-label'));
const texts = (select: HTMLSelectElement) => [...select.options].map((one) => one.text);

async function choose(page: Page<unknown>, name: string, text: string, nth = 0) {
  await userEvent.selectOptions(control(name, nth), text);
  await page.settle();
}

describe('bs-filter-builder', () => {
  it('adds a rule, and fills it', async () => {
    const page = await Page.open(Host);
    await page.click(button('Add a rule'));
    expect(page.host.value()).toEqual({
      logic: 'and',
      rules: [{ field: 'name', op: 'contains', value: '' }],
    });
    expect(names()).toEqual(['Filter', 'Rule 1']);
    expect(document.activeElement).toBe(control('Field'));
    await page.press('{Tab}{Tab}');
    expect(document.activeElement).toBe(control('Value'));
    await page.press('fram');
    expect(control('Value').value).toBe('fram');
    expect(page.host.value().rules).toEqual([{ field: 'name', op: 'contains', value: 'fram' }]);
    await choose(page, 'Comparison', 'starts with');
    expect(page.host.value().rules).toEqual([{ field: 'name', op: 'startsWith', value: 'fram' }]);
    await choose(page, 'Comparison', 'is empty');
    expect(page.host.value().rules).toEqual([{ field: 'name', op: 'empty' }]);
    expect(control('Value')).toBeUndefined();
  });

  it('has an editor for each type', async () => {
    const page = await Page.open(Host);
    await page.click(button('Add a rule'));
    const rule = () => page.host.value().rules[0];

    await choose(page, 'Field', 'Tons');
    expect(rule()).toEqual({ field: 'tons', op: 'eq', value: null });
    await choose(page, 'Comparison', 'is less than');
    await userEvent.fill(control('Value'), '12');
    await page.settle();
    expect(rule()).toEqual({ field: 'tons', op: 'lt', value: 12 });
    await choose(page, 'Comparison', 'is between');
    expect(rule()).toEqual({ field: 'tons', op: 'between', value: [12, null] });
    await userEvent.fill(control('To'), '20');
    await page.settle();
    expect(rule()).toEqual({ field: 'tons', op: 'between', value: [12, 20] });
    expect(control('From').value).toBe('12');

    await choose(page, 'Field', 'Day');
    expect(texts(control<HTMLSelectElement>('Comparison'))).toContain('is on or before');
    await userEvent.fill(control('Value'), '2026/12/31');
    await page.press('{Enter}');
    expect(rule()).toEqual({ field: 'day', op: 'eq', value: '2026-12-31' });

    await choose(page, 'Field', 'Open');
    await page.click(control('Value'));
    await page.click(option('No'));
    expect(rule()).toEqual({ field: 'open', op: 'eq', value: false });

    await choose(page, 'Field', 'Port');
    await choose(page, 'Comparison', 'is any of');
    await page.click(control('Value'));
    await page.click(option('Shiraz'));
    expect(rule()).toEqual({ field: 'port', op: 'in', value: [2] });
    await page.press('{Escape}');
    await choose(page, 'Comparison', 'is not');
    expect(rule()).toEqual({ field: 'port', op: 'ne', value: 2 });

    await choose(page, 'Field', 'Note');
    expect(texts(control<HTMLSelectElement>('Comparison'))).toEqual(['is', 'is empty']);
    await choose(page, 'Field', 'Stars');
    await page.click('#own');
    expect(rule()).toEqual({ field: 'stars', op: 'eq', value: 5 });
    expect(el('#own').textContent!.trim()).toBe('Stars 5');
  });

  it('puts groups into groups, as deep as is allowed', async () => {
    const page = await Page.open(Host, (host) => host.maxDepth.set(2));
    await page.click(button('Add a rule'));
    await page.click(button('Add a group'));
    expect(page.host.value().rules[1]).toEqual({
      logic: 'or',
      rules: [{ field: 'name', op: 'contains', value: '' }],
    });
    expect(names()).toEqual(['Filter', 'Rule 1', 'Group 2', 'Rule 1']);
    // The outer one is last.
    expect(document.querySelectorAll('.add button').length).toBe(3);
    expect((document.activeElement as HTMLInputElement).type).toBe('radio');
    expect((document.activeElement as HTMLInputElement).checked).toBe(true);
    await page.press('{ArrowUp}');
    expect((page.host.value().rules[1] as BsFilterGroup).logic).toBe('and');
    await userEvent.fill(control('Value', 1), 'x');
    await page.settle();
    expect((page.host.value().rules[1] as BsFilterGroup).rules[0]).toMatchObject({ value: 'x' });
    expect(page.host.value().rules[0]).toMatchObject({ value: '' });
  });

  it('removes, and the focus goes to the one before', async () => {
    const page = await Page.open(Host, (host) =>
      host.value.set({
        logic: 'or',
        rules: [
          { field: 'name', op: 'eq', value: 'a' },
          { logic: 'and', rules: [{ field: 'tons', op: 'eq', value: 1 }] },
          { field: 'name', op: 'eq', value: 'c' },
        ],
      }),
    );
    await page.click(button('Remove rule 3'));
    expect(page.host.value().rules.length).toBe(2);
    expect(el('bs-filter-builder + [role=status]').textContent).toBe('Removed');
    await vi.waitFor(() =>
      expect(document.activeElement!.closest('[role=group]')!.ariaLabel).toBe('Group 2'),
    );
    await page.click(button('Remove group 2'));
    expect(page.host.value().rules).toEqual([{ field: 'name', op: 'eq', value: 'a' }]);
    await vi.waitFor(() => expect(document.activeElement).toBe(control('Field')));
    await page.click(button('Remove rule 1'));
    expect(page.host.value()).toEqual({ logic: 'or', rules: [] });
    await vi.waitFor(() => expect(document.activeElement).toBe(button('Add a rule')));
  });

  it('shows a filter whose field is gone, and lets people change it', async () => {
    const page = await Page.open(Host, (host) =>
      host.value.set({ logic: 'and', rules: [{ field: 'old', op: 'eq', value: 'a' }] }),
    );
    expect(control<HTMLSelectElement>('Field').value).toBe('old');
    expect(control('Comparison')).toBeUndefined();
    await choose(page, 'Field', 'Tons');
    expect(page.host.value().rules).toEqual([{ field: 'tons', op: 'eq', value: null }]);
  });

  it('is off while disabled', async () => {
    await Page.open(Host, (host) => {
      host.disabled.set(true);
      host.value.set({ logic: 'and', rules: [{ field: 'port', op: 'eq', value: 1 }] });
    });
    const controls = document.querySelectorAll<HTMLButtonElement>(
      'bs-filter-builder :is(input, select, button)',
    );
    expect(controls.length).toBeGreaterThan(6);
    for (const one of controls) expect(one.disabled).toBe(true);
  });

  it('keeps an own editor from changing it while disabled', async () => {
    const value = { logic: 'and', rules: [{ field: 'stars', op: 'eq', value: 4 }] } as const;
    const page = await Page.open(Host, (host) => {
      host.disabled.set(true);
      host.value.set(value);
    });
    expect(el('#own').textContent!.trim()).toBe('Stars 4 off');
    await page.click('#own');
    expect(page.host.value()).toBe(value);
  });

  it('takes small numbers', async () => {
    const page = await Page.open(Host, (host) =>
      host.value.set({ logic: 'and', rules: [{ field: 'tons', op: 'eq', value: 1.08345 }] }),
    );
    expect(control('Value').value).toBe('1.08345');
    await userEvent.fill(control('Value'), '0.0005');
    await page.settle();
    expect(page.host.value().rules).toEqual([{ field: 'tons', op: 'eq', value: 0.0005 }]);
  });

  it.each(['ltr', 'rtl'] as const)('fits into a small place, %s', async (dir) => {
    await Page.open(Host, (host) => {
      host.dir.set(dir);
      host.width.set('17rem');
      host.value.set({
        logic: 'and',
        rules: [
          {
            logic: 'or',
            rules: [
              { logic: 'and', rules: [{ field: 'day', op: 'between', value: [null, null] }] },
            ],
          },
        ],
      });
    });
    const box = el('bs-filter-builder').getBoundingClientRect();
    for (const one of document.querySelectorAll('bs-filter-builder :is(input, select, button)')) {
      const { left, right } = one.getBoundingClientRect();
      expect(left).toBeGreaterThanOrEqual(box.left - 1);
      expect(right).toBeLessThanOrEqual(box.right + 1);
    }
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    await Page.open(Host, (host) =>
      host.value.set({
        logic: 'and',
        rules: [
          { field: 'name', op: 'eq', value: 'a' },
          { field: 'day', op: 'between', value: [null, null] },
          { logic: 'or', rules: [{ field: 'port', op: 'in', value: [1] }] },
        ],
      }),
    );
    await expectAccessible();
    document.documentElement.removeAttribute('data-bs-theme');
  });
});

@Component({
  imports: [BsFilterBuilder, BsForm, BsFormField, FormField, ReactiveFormsModule],
  template: `
    <form bsForm>
      <bs-form-field
        id="reactive"
        label="Rows"
        [messages]="{ bsFilterIncomplete: 'Fill in every rule.' }"
      >
        <bs-filter-builder [fields]="fields" [formControl]="control" />
      </bs-form-field>
    </form>
    <form id="plain">
      <bs-filter-builder aria-label="Plain" [fields]="fields" [(value)]="plain" />
      <button type="reset">Reset</button>
    </form>
    <form id="kept">
      <bs-filter-builder aria-label="Kept" [fields]="fields" [formControl]="kept" />
      <button type="reset" (click)="kept.reset()">Reset</button>
    </form>
    <bs-form-field id="signals" label="Others">
      <bs-filter-builder [fields]="fields" [formField]="fields2" />
    </bs-form-field>
  `,
})
class FormHost {
  readonly fields = FIELDS;
  readonly control = new FormControl<BsFilterGroup>(
    { logic: 'and', rules: [{ field: 'name', op: 'eq', value: '' }] },
    { nonNullable: true },
  );
  readonly plain = signal<BsFilterGroup>(ALL);
  readonly kept = new FormControl<BsFilterGroup>(ALL, { nonNullable: true });
  readonly data = signal<BsFilterGroup>(NONE);
  readonly fields2 = form(this.data);
}

describe('bs-filter-builder in a form', () => {
  it('shows its value again after a reset of the form', async () => {
    const page = await Page.open(FormHost);
    const shown = (id: string) => [
      ...[...document.querySelectorAll<HTMLInputElement>(`#${id} input:not([type=radio])`)].map(
        ({ value }) => value,
      ),
      ...[...document.querySelectorAll<HTMLSelectElement>(`#${id} select`)].map(
        ({ value }) => value,
      ),
      document.querySelectorAll(`#${id} input:checked`).length,
    ];
    const before = shown('plain');
    expect(before).toContain('fram');
    expect(shown('kept')).toEqual(before);
    await userEvent.fill(el('#kept input:not([type=radio])'), 'other');
    for (const id of ['plain', 'kept']) {
      await page.click(`#${id} button[type=reset]`);
      await expect.poll(() => shown(id)).toEqual(before);
    }
    expect(page.host.plain()).toEqual(ALL);
    expect(page.host.kept.value).toEqual(ALL);
    // It can be changed again.
    await userEvent.fill(el('#plain input:not([type=radio])'), 'new');
    await page.settle();
    expect(page.host.plain().rules[0]).toEqual({ field: 'name', op: 'eq', value: 'new' });
  });

  it('marks only the end that is missing, and only once people have left', async () => {
    const page = await Page.open(FormHost, (host) =>
      host.control.setValue({
        logic: 'and',
        rules: [{ field: 'tons', op: 'between', value: [12, null] }],
      }),
    );
    const [from, to] = document.querySelectorAll<HTMLInputElement>('#reactive .parts input');
    to.focus();
    // They look something up in another window.
    to.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(page.host.control.touched).toBe(false);
    await page.click('#signals button');
    expect(from.getAttribute('aria-invalid')).toBeNull();
    expect(to.getAttribute('aria-invalid')).toBe('true');
  });

  it('is wrong while a rule is not complete', async () => {
    const page = await Page.open(FormHost);
    const builder = el('#reactive bs-filter-builder');
    expect(page.host.control.errors).toEqual({ bsFilterIncomplete: true });
    expect(document.getElementById(builder.getAttribute('aria-labelledby')!)!.textContent).toBe(
      'Rows',
    );
    expect(control('Value').getAttribute('aria-invalid')).toBeNull();
    await page.click(control('Value'));
    await page.press('{Shift>}{Tab}{/Shift}');
    expect(page.host.control.touched).toBe(false);
    await page.click('#signals button');
    expect(page.host.control.touched).toBe(true);
    expect(el('#reactive .invalid-feedback').textContent!.trim()).toBe('Fill in every rule.');
    expect(control('Value').getAttribute('aria-invalid')).toBe('true');
    await expectAccessible();
    await userEvent.fill(control('Value'), 'a');
    await page.settle();
    expect(page.host.control.value.rules).toEqual([{ field: 'name', op: 'eq', value: 'a' }]);
    expect(page.host.control.valid).toBe(true);
    page.host.control.disable();
    await page.settle();
    expect(control<HTMLInputElement>('Value').disabled).toBe(true);
    page.host.control.reset(null as never);
    await page.settle();
    expect(document.querySelectorAll('#reactive .item').length).toBe(0);
  });

  it('works with Signal Forms', async () => {
    const page = await Page.open(FormHost);
    await page.click('#signals .add button');
    expect(page.host.data().rules.length).toBe(1);
    expect(page.host.fields2().valid()).toBe(false);
  });
});
