import { Component, signal } from '@angular/core';
import { cal, freezeToday, render } from '../../../testing/datepicker';
import { BsDatepicker } from './datepicker';
import type { BsDateRange, BsDayInfo } from './datepicker-base';
import { BsInputDatepicker } from './input-datepicker';

/** Attributes that Bootstrap styles and we leave out on purpose. */
const SKIPPED: string[] = [];

/** Every `data-vc…` attribute in the page's stylesheets, as `name` or `name=value`. */
function styled(): Set<string> {
  const found = new Set<string>();
  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule) {
        const matches = rule.selectorText.matchAll(
          /\[(data-vc[\w-]*)(?:[~|^$*]?="?([^"\]]*)"?)?\]/g,
        );
        for (const [, name, value] of matches) found.add(value ? `${name}=${value}` : name);
      }
      if ('cssRules' in rule) visit(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of document.styleSheets) visit(sheet.cssRules);
  return found;
}

describe('markup contract with Bootstrap', () => {
  freezeToday();

  @Component({
    imports: [BsDatepicker, BsInputDatepicker],
    template: `
      <bs-datepicker
        mode="range"
        [(value)]="range"
        [displayMonths]="months()"
        [markDisabled]="off"
      />
      <input
        bsDatepicker
        #picker="bsDatepicker"
        style="position: fixed; inset-inline-start: 0"
        [style.inset-block]="atEnd() ? 'auto 0' : '0 auto'"
      />
      <button id="toggle" (click)="picker.toggle()">Toggle</button>
    `,
  })
  class Host {
    readonly range = signal<BsDateRange<string> | null>({ start: '2026-12-08', end: '2026-12-10' });
    readonly months = signal(1);
    readonly atEnd = signal(false);
    readonly off = (_: unknown, { value }: BsDayInfo<string>) => value === '2026-12-03';
  }

  it('covers every data-vc attribute that Bootstrap targets', async () => {
    const wanted = styled();
    expect(wanted.size).toBeGreaterThan(40);

    const fixture = await render(Host);
    const host = fixture.componentInstance;
    const shown = new Set<string>();
    const look = () => {
      for (const element of document.querySelectorAll('*')) {
        for (const { name, value } of element.attributes) {
          if (name.startsWith('data-vc')) shown.add(name).add(`${name}=${value}`);
        }
      }
    };
    const collect = async () => {
      await fixture.whenStable();
      look();
    };

    await collect();
    host.range.set({ start: '2026-12-08', end: '2026-12-08' });
    host.months.set(2);
    await collect();
    host.months.set(1);
    cal.day('2026-12-14').click();
    cal.day('2026-12-14').focus();
    await collect();
    cal.day('2026-12-16').focus();
    await collect();
    for (const part of ['month', 'year'] as const) {
      cal.button(part).click();
      await collect();
    }
    for (const atEnd of [false, true]) {
      host.atEnd.set(atEnd);
      await fixture.whenStable();
      document.querySelector<HTMLElement>('#toggle')!.click();
      await vi.waitFor(async () => {
        await collect();
        expect(shown).toContain(`data-vc-position=${atEnd ? 'top' : 'bottom'}`);
      });
      document.querySelector<HTMLElement>('#toggle')!.click();
      // At once: the popup is gone as soon as it has faded out.
      look();
    }

    const missing = [...wanted].filter((item) => !shown.has(item) && !SKIPPED.includes(item));
    expect(missing).toEqual([]);
  });
});
