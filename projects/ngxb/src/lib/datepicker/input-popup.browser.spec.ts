import { Component, effect, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { page, userEvent } from 'vitest/browser';
import { cal, freezeToday } from '../../../testing/datepicker';
import type { BsDateRange } from './datepicker-base';
import { BsInputDatepicker } from './input-datepicker';
import type { BsDatepickerMode } from './selection';

@Component({
  imports: [BsInputDatepicker, ReactiveFormsModule],
  template: `
    <button id="before">Before</button>
    @if (shown()) {
      <div [dir]="dir()" data-bs-theme="dark" style="padding: 1rem">
        <label for="date">Departure</label>
        <div class="input-group" style="inline-size: 320px">
          <input
            class="form-control"
            id="date"
            bsDatepicker
            #picker="bsDatepicker"
            locale="en"
            [mode]="mode()"
            [formControl]="control"
            [toggleElement]="btn"
            [showOnFocus]="showOnFocus()"
            [displayMonths]="displayMonths()"
            [readonly]="readonly()"
          />
          <button #btn id="toggle" type="button" class="btn-solid" aria-label="Choose">+</button>
        </div>
        <button id="open" (click)="picker.open()">Open</button>
        <button id="go" (click)="picker.navigateTo('2030-05-06')">Go</button>
        <output>{{ picker.isOpen() }}</output>
      </div>
    }
    <!-- Beside the popup, which would cover it. Safari focuses a clicked button only with tabindex. -->
    <button id="after" tabindex="0" style="margin-inline-start: 600px">After</button>
  `,
})
class Host {
  readonly shown = signal(true);
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly mode = signal<BsDatepickerMode>('single');
  readonly showOnFocus = signal(false);
  readonly displayMonths = signal(1);
  readonly readonly = signal(false);
  readonly control = new FormControl<unknown>(null);
}

describe('input[bsDatepicker] popup', () => {
  freezeToday();
  let fixture: ComponentFixture<Host>;
  let host: Host;

  const el = (selector: string) => document.querySelector<HTMLElement>(selector)!;
  const field = () => el('#date') as HTMLInputElement;
  const toggle = () => el('#toggle');
  const popups = () => document.querySelectorAll('[data-vc="calendar"]');
  const popup = () => el('[data-vc="calendar"]:not([data-vc-calendar-closing])');

  const start = async (setup: (host: Host) => void = () => {}) => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    setup(host);
    await fixture.whenStable();
  };
  const settle = async () => {
    await fixture.whenStable();
    await fixture.whenStable();
  };
  const click = async (target: HTMLElement) => {
    await userEvent.click(target, { timeout: 10_000 });
    await settle();
  };
  const press = async (keys: string) => {
    await userEvent.keyboard(keys);
    await settle();
  };
  const gone = () => vi.waitFor(() => expect(popups().length).toBe(0));

  it('opens in the top layer beside the input, with its direction and theme', async () => {
    await start((h) => h.dir.set('rtl'));
    await click(toggle());
    expect(popup().matches(':popover-open')).toBe(true);
    expect(field().nextElementSibling).toBe(popup());
    expect(getComputedStyle(popup()).direction).toBe('rtl');
    expect(getComputedStyle(popup()).colorScheme).toBe('dark');
    await vi.waitFor(() => {
      const box = popup().getBoundingClientRect();
      expect(box.top).toBeCloseTo(field().getBoundingClientRect().bottom + 4, 0);
      expect(box.right).toBeCloseTo(field().getBoundingClientRect().right, 0);
    });
    expect(popup().getAttribute('data-vc-position')).toBe('bottom');
    expect(el('output').textContent).toBe('true');
  });

  it('does not change the corners of an input group', async () => {
    await start();
    const corners = () =>
      [field(), toggle()].map((element) => {
        const style = getComputedStyle(element);
        return [style.borderStartEndRadius, style.borderStartStartRadius];
      });
    const before = corners();
    await click(toggle());
    expect(corners()).toEqual(before);
  });

  it.each(['form-field', 'form-control form-adorn'])(
    'does not change the input inside .%s',
    async (wrapper) => {
      @Component({
        imports: [BsInputDatepicker],
        template: `
          <div [class]="wrapper()">
            <input class="form-ghost" bsDatepicker #picker="bsDatepicker" aria-label="Date" />
            <button type="button" (click)="picker.open()">Open</button>
          </div>
        `,
      })
      class WrapperHost {
        readonly wrapper = signal(wrapper);
      }
      const wrapped = TestBed.createComponent(WrapperHost);
      wrapped.nativeElement.style.padding = '1rem';
      await wrapped.whenStable();
      const input = document.querySelector('input')!;
      const box = () =>
        JSON.stringify([input, input.parentElement!].map((e) => e.getBoundingClientRect()));
      const before = box();
      wrapped.nativeElement.querySelector('button').click();
      await wrapped.whenStable();
      expect(popups().length).toBe(1);
      expect(box()).toBe(before);
      if (wrapper.includes('form-adorn')) {
        // The border belongs to the wrapper, so the popup lines up with that.
        await vi.waitFor(() => {
          const outer = input.parentElement!.getBoundingClientRect();
          const inner = popup().getBoundingClientRect();
          expect(inner.top).toBeCloseTo(outer.bottom + 4, 0);
          expect(inner.left).toBeCloseTo(outer.left, 0);
        });
      }
    },
  );

  it('opens from the button with focus on the day, and Escape returns there', async () => {
    await start((h) => h.control.setValue('2026-12-10'));
    await click(toggle());
    expect(document.activeElement).toBe(cal.day('2026-12-10'));
    await press('{Escape}');
    expect(document.activeElement).toBe(toggle());
    expect(el('output').textContent).toBe('false');
    await gone();
  });

  it('open() moves focus in, and Escape returns to the input', async () => {
    await start();
    await click(el('#open'));
    expect(document.activeElement).toBe(cal.day('2026-12-25'));
    await press('{Escape}');
    expect(document.activeElement).toBe(field());
    await gone();
  });

  it('opens on focus without moving it, and only when asked to', async () => {
    await start();
    field().focus();
    await settle();
    expect(popups().length).toBe(0);
    el('#before').focus();
    host.showOnFocus.set(true);
    await settle();
    field().focus();
    await settle();
    expect(popups().length).toBe(1);
    expect(document.activeElement).toBe(field());
  });

  it('does not reopen when focus returns to the input, but opens again on a click', async () => {
    await start((h) => h.showOnFocus.set(true));
    await click(field());
    await click(cal.day('2026-12-10'));
    expect(document.activeElement).toBe(field());
    await gone();
    await click(field());
    expect(popups().length).toBe(1);
  });

  it.each<[BsDatepickerMode, unknown]>([
    ['single', '2026-12-10'],
    ['range', { start: '2026-12-10', end: '2026-12-12' } satisfies BsDateRange<string>],
  ])('closes on a completed choice in %s mode', async (mode, value) => {
    await start((h) => h.mode.set(mode));
    await click(toggle());
    await click(cal.day('2026-12-10'));
    if (mode === 'range') {
      expect(popup()).toBeTruthy();
      await click(cal.day('2026-12-12'));
    }
    expect(host.control.value).toEqual(value);
    expect(document.activeElement).toBe(toggle());
    await gone();
  });

  it('stays open in multiple mode, and when a single day is cleared', async () => {
    await start((h) => h.mode.set('multiple'));
    await click(toggle());
    await click(cal.day('2026-12-10'));
    await click(cal.day('2026-12-12'));
    expect(popup()).toBeTruthy();
    expect(host.control.value).toEqual(['2026-12-10', '2026-12-12']);
    host.mode.set('single');
    host.control.setValue('2026-12-10');
    await settle();
    await click(cal.day('2026-12-10'));
    expect(host.control.value).toBeNull();
    expect(popup()).toBeTruthy();
  });

  it('closing with an unfinished range restores the previous one', async () => {
    const old = { start: '2026-12-01', end: '2026-12-02' };
    await start((h) => {
      h.mode.set('range');
      h.control.setValue(old);
    });
    await click(toggle());
    await click(cal.day('2026-12-10'));
    await press('{Escape}');
    await gone();
    expect(host.control.value).toEqual(old);
    await click(toggle());
    expect(cal.marked('data-vc-date-selected')).toEqual(['2026-12-01 first', '2026-12-02 last']);
  });

  it('closes on a click outside and leaves focus alone', async () => {
    await start();
    await click(toggle());
    await click(el('#after'));
    expect(document.activeElement).toBe(el('#after'));
    await gone();
  });

  it('closes when Tab leaves the last control', async () => {
    await start((h) => h.showOnFocus.set(true));
    await click(field());
    await press('{Tab}');
    expect(popup().contains(document.activeElement)).toBe(true);
    for (let i = 0; i < 8 && document.activeElement !== toggle(); i++) await press('{Tab}');
    expect(document.activeElement).toBe(toggle());
    expect(popup()).toBeTruthy();
    await press('{Tab}');
    await gone();
  });

  it('the linked button toggles, and does not reopen', async () => {
    await start((h) => h.showOnFocus.set(true));
    await click(toggle());
    expect(popups().length).toBe(1);
    await click(toggle());
    await gone();
    await click(field());
    expect(popups().length).toBe(1);
    await click(toggle());
    await gone();
  });

  it('Escape closes the popup but not a surrounding dialog', async () => {
    await start();
    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    dialog.append(fixture.nativeElement);
    dialog.showModal();
    await click(toggle());
    await press('{Escape}');
    await gone();
    expect(dialog.open).toBe(true);
    await press('{Escape}');
    expect(dialog.open).toBe(false);
    document.body.append(fixture.nativeElement);
    dialog.remove();
  });

  it('describes the popup to assistive technology', async () => {
    await start();
    expect(toggle().getAttribute('aria-haspopup')).toBe('dialog');
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(toggle().hasAttribute('aria-controls')).toBe(false);
    await click(toggle());
    expect(popup().role).toBe('dialog');
    expect(popup().ariaLabel).toBe('Departure');
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(toggle().getAttribute('aria-controls')).toBe(popup().id);
    expect(field().hasAttribute('aria-expanded')).toBe(false);
    expect(field().hasAttribute('aria-haspopup')).toBe(false);
    expect(field().hasAttribute('aria-controls')).toBe(false);
  });

  it('describes the popup on the input only when focus opens it', async () => {
    await start((h) => h.showOnFocus.set(true));
    expect(field().getAttribute('aria-haspopup')).toBe('dialog');
    expect(field().hasAttribute('aria-controls')).toBe(false);
    await click(field());
    expect(field().getAttribute('aria-controls')).toBe(popup().id);
    expect(field().hasAttribute('aria-expanded')).toBe(false);
  });

  it('is touched when focus leaves the input, popup and button, not between them', async () => {
    await start((h) => h.showOnFocus.set(true));
    await click(field());
    await press('{Tab}');
    await click(toggle());
    await click(toggle());
    expect(host.control.touched).toBe(false);
    await click(el('#after'));
    expect(host.control.touched).toBe(true);
  });

  it('shows one month on a narrow screen', async () => {
    await start((h) => h.displayMonths.set(2));
    await click(toggle());
    expect(cal.headings().length).toBe(2);
    await page.viewport(500, 800);
    await vi.waitFor(() => expect(cal.headings().length).toBe(1));
    await page.viewport(1280, 800);
    await vi.waitFor(() => expect(cal.headings().length).toBe(2));
  });

  it('starts from the selected month again each time it opens', async () => {
    await start();
    await click(toggle());
    cal.arrow('next').click();
    await settle();
    expect(cal.heading()).toBe('January 2027');
    await press('{Escape}');
    await gone();
    await click(toggle());
    expect(cal.heading()).toBe('December 2026');
  });

  it('opens on the month asked for with navigateTo(), once', async () => {
    await start((h) => h.control.setValue('2026-12-10'));
    el('#go').click();
    await click(toggle());
    expect(cal.heading()).toBe('May 2030');
    await press('{Escape}');
    await gone();
    await click(toggle());
    expect(cal.heading()).toBe('December 2026');
    await press('{Escape}');
    await gone();
    el('#go').click();
    host.control.setValue('2027-02-03');
    await settle();
    await click(toggle());
    expect(cal.heading()).toBe('February 2027');
  });

  it('leaves nothing behind when removed while open', async () => {
    const add = [EventTarget.prototype, window as EventTarget].map((o) =>
      vi.spyOn(o, 'addEventListener'),
    );
    const remove = [EventTarget.prototype, window as EventTarget].map((o) =>
      vi.spyOn(o, 'removeEventListener'),
    );
    const observe = vi.spyOn(ResizeObserver.prototype, 'observe');
    const disconnect = vi.spyOn(ResizeObserver.prototype, 'disconnect');
    const errors = vi.spyOn(console, 'error');
    await start();
    vi.clearAllMocks();
    toggle().click();
    await settle();
    /** Listeners on things that outlive the popup, such as `Window scroll`. */
    const listeners = (spies: typeof add) =>
      spies.flatMap(({ mock }) =>
        mock.contexts.flatMap((target, i) =>
          target === window || target === document || target instanceof MediaQueryList
            ? [`${(target as object).constructor.name} ${mock.calls[i][0]}`]
            : [],
        ),
      );
    const added = listeners(add);
    host.shown.set(false);
    await settle();
    expect(popups().length).toBe(0);
    expect(added.sort()).toEqual([
      'HTMLDocument keydown',
      'HTMLDocument pointerdown',
      'MediaQueryList change',
      'Window resize',
      'Window scroll',
      'Window transitionend',
    ]);
    // The last one belongs to the input, and was there before.
    expect(listeners(remove).sort()).toEqual([...added, 'HTMLDocument reset'].sort());
    expect(new Set(disconnect.mock.contexts)).toEqual(new Set(observe.mock.contexts));
    el('#after').click();
    window.dispatchEvent(new Event('resize'));
    await settle();
    expect(errors).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('may be removed while it is closing', async () => {
    await start();
    await click(toggle());
    toggle().click();
    host.shown.set(false);
    await settle();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(popups().length).toBe(0);
  });

  it('ends open after a second toggle during the closing animation', async () => {
    await start();
    await click(toggle());
    toggle().click();
    expect(el('[data-vc-calendar-closing]')).toBeTruthy();
    toggle().click();
    await settle();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(popups().length).toBe(1);
    expect(popup().matches(':popover-open')).toBe(true);
    expect(el('output').textContent).toBe('true');
  });

  it('ignores a second click on a day while it closes', async () => {
    await start();
    await click(toggle());
    await userEvent.dblClick(cal.day('2026-12-10'));
    await gone();
    expect(host.control.value).toBe('2026-12-10');
  });

  it('closes, although an effect has opened it', async () => {
    @Component({
      imports: [BsInputDatepicker],
      template: `<input bsDatepicker aria-label="Date" locale="en" />`,
    })
    class Opening {
      readonly isNew = signal(true);
      private readonly picker = viewChild.required(BsInputDatepicker);
      constructor() {
        effect(() => {
          if (this.isNew()) this.picker().open();
        });
      }
    }
    const opening = TestBed.createComponent(Opening);
    await opening.whenStable();
    expect(popup()).not.toBeNull();
    await userEvent.keyboard('{Escape}');
    await opening.whenStable();
    expect(popup()).toBeNull();
  });

  it('is not a part of a label around the input', async () => {
    @Component({
      imports: [BsInputDatepicker],
      template: `<label>Departure <input bsDatepicker locale="en" /></label>`,
    })
    class InsideLabel {}
    const inside = TestBed.createComponent(InsideLabel);
    await inside.whenStable();
    document.querySelector('input')!.focus();
    await inside.whenStable();
    expect(popup().ariaLabel).toBe('Departure');
    expect(popup().closest('label')).toBeNull();
    expect(page.getByRole('textbox', { name: 'Departure', exact: true }).query()).not.toBeNull();
    inside.destroy();
    expect(popup()).toBeNull();
  });

  it('takes its name from aria-labelledby, like the input', async () => {
    @Component({
      imports: [BsInputDatepicker],
      template: `
        <h2 id="trip">Trip</h2>
        <span id="day">departure</span>
        <label>Label <input bsDatepicker aria-labelledby="trip day" /></label>
      `,
    })
    class LabelledHost {}
    const labelled = TestBed.createComponent(LabelledHost);
    await labelled.whenStable();
    document.querySelector('input')!.focus();
    await labelled.whenStable();
    const dialog = page.getByRole('dialog', { name: 'Trip departure', exact: true });
    expect(dialog.query()).toBe(popup());
  });

  it.each<[string, (host: Host) => void]>([
    ['read-only', (h) => h.readonly.set(true)],
    ['disabled', (h) => h.control.disable()],
  ])('closes when the field becomes %s, without choosing anything', async (_, change) => {
    await start((h) => h.control.setValue('2026-12-10'));
    await click(toggle());
    expect(document.activeElement).toBe(cal.day('2026-12-10'));
    change(host);
    await settle();
    expect(el('output').textContent).toBe('false');
    expect(document.activeElement).toBe(toggle());
    await gone();
    expect(host.control.value).toBe('2026-12-10');
  });

  it('opens on focus again after it was disabled while open', async () => {
    await start((h) => h.showOnFocus.set(true));
    await click(field());
    host.control.disable();
    await settle();
    await gone();
    host.control.enable();
    await settle();
    el('#before').focus();
    field().focus();
    await settle();
    expect(popups().length).toBe(1);
  });

  it('does not open when disabled or read-only', async () => {
    await start((h) => h.control.disable());
    await click(toggle());
    expect(popups().length).toBe(0);
    host.control.enable();
    host.readonly.set(true);
    await settle();
    expect(field().readOnly).toBe(true);
    await click(toggle());
    expect(popups().length).toBe(0);
  });
});
