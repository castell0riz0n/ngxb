import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsListbox, BsListboxOption } from './public-api';

const OPTIONS = `
  @for (city of cities(); track city.id) {
    <div [id]="city.id" [bsListboxOption]="city.id" [disabled]="city.id === 'yazd'">{{ city.name }}</div>
  }
`;

class Cities {
  readonly cities = signal([
    { id: 'tehran', name: 'Tehran' },
    { id: 'shiraz', name: 'Shiraz' },
    { id: 'yazd', name: 'Yazd' },
    { id: 'tabriz', name: 'Tabriz' },
  ]);
}

@Component({
  imports: [BsListbox, BsListboxOption],
  template: `
    <h1>Text</h1>
    <div [dir]="dir()">
      <div
        id="list"
        bsListbox
        aria-label="City"
        [multi]="multi()"
        [orientation]="orientation()"
        [wrap]="wrap()"
        [readonly]="readonly()"
        [disabled]="disabled()"
        [(value)]="value"
      >
        ${OPTIONS}
      </div>
    </div>
  `,
})
class Host extends Cities {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly multi = signal(false);
  readonly orientation = signal<'horizontal' | 'vertical'>('vertical');
  readonly wrap = signal(true);
  readonly readonly = signal(false);
  readonly disabled = signal(false);
  readonly value = signal<string | string[] | null>(null);
}

@Component({
  imports: [BsListbox, BsListboxOption, ReactiveFormsModule],
  template: `<div id="list" bsListbox [formControl]="city">${OPTIONS}</div>`,
})
class ReactiveHost extends Cities {
  readonly city = new FormControl<string | null>('shiraz', Validators.required);
}

@Component({
  imports: [BsListbox, BsListboxOption, FormsModule],
  template: `<div id="list" bsListbox [(ngModel)]="city">${OPTIONS}</div>`,
})
class ModelHost extends Cities {
  readonly city = signal<string | null>('shiraz');
}

@Component({
  imports: [BsListbox, BsListboxOption, FormField],
  template: `<div id="list" bsListbox [formField]="form">${OPTIONS}</div>`,
})
class SignalHost extends Cities {
  readonly city = signal<string | null>('shiraz');
  readonly form = form(this.city);
}

const chosen = () => [...document.querySelectorAll('[aria-selected=true]')].map(({ id }) => id);

describe('[bsListbox]', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it("has Bootstrap's classes and the right roles", async () => {
    const page = await Page.open(Host, (host) => host.value.set('shiraz'));
    expect(el('#list').className).toBe('list-group');
    expect(el('#list').role).toBe('listbox');
    expect(el('#shiraz').className).toBe('list-group-item list-group-item-action active');
    expect(el('#shiraz').role).toBe('option');
    expect(el('#yazd').className).toBe('list-group-item list-group-item-action disabled');
    page.host.orientation.set('horizontal');
    await page.settle();
    expect(getComputedStyle(el('#list')).flexDirection).toBe('row');
  });

  it('chooses nothing by itself, nor while the arrows move', async () => {
    const page = await Page.open(Host);
    expect(chosen()).toEqual([]);
    await page.press('{Tab}');
    expect(document.activeElement).toBe(el('#tehran'));
    await page.press('{ArrowDown}');
    expect(document.activeElement).toBe(el('#shiraz'));
    expect(page.host.value()).toBeNull();
  });

  it('chooses one with Space, Enter or a click, and takes it back', async () => {
    const page = await Page.open(Host);
    await page.click('#shiraz');
    expect(page.host.value()).toBe('shiraz');
    await page.press('{ArrowUp} ');
    expect(page.host.value()).toBe('tehran');
    expect(chosen()).toEqual(['tehran']);
    await page.press('{Enter}');
    expect(page.host.value()).toBeNull();
    expect(chosen()).toEqual([]);
  });

  it('chooses several with multi', async () => {
    const page = await Page.open(Host, (host) => {
      host.multi.set(true);
      host.value.set(['tabriz']);
    });
    expect(el('#list').getAttribute('aria-multiselectable')).toBe('true');
    await page.click('#tehran');
    expect(page.host.value()).toEqual(['tabriz', 'tehran']);
    await page.press('{Shift>}{ArrowDown}{/Shift}');
    expect(chosen()).toEqual(['tehran', 'shiraz', 'tabriz']);
    await page.click('#tabriz');
    expect(page.host.value()).toEqual(['tehran', 'shiraz']);
  });

  it('starts at the chosen option', async () => {
    const page = await Page.open(Host, (host) => host.value.set('tabriz'));
    await page.press('{Tab}');
    expect(document.activeElement).toBe(el('#tabriz'));
  });

  it('keeps a value whose option comes later, or goes away', async () => {
    const page = await Page.open(Host, (host) => host.value.set('qom'));
    expect(page.host.value()).toBe('qom');
    page.host.cities.update((cities) => [...cities, { id: 'qom', name: 'Qom' }]);
    await page.settle();
    expect(chosen()).toEqual(['qom']);
    page.host.cities.update((cities) => cities.slice(0, 2));
    await page.settle();
    expect(page.host.value()).toBe('qom');

    page.host.multi.set(true);
    page.host.value.set(['qom']);
    await page.settle();
    await page.click('#tehran');
    expect(page.host.value()).toEqual(['qom', 'tehran']);
  });

  it.each(['ltr', 'rtl'] as const)('moves sideways in %s', async (dir) => {
    const page = await Page.open(Host, (host) => {
      host.dir.set(dir);
      host.orientation.set('horizontal');
    });
    el('#tehran').focus();
    await page.press(dir === 'ltr' ? '{ArrowRight}' : '{ArrowLeft}');
    expect(document.activeElement).toBe(el('#shiraz'));
    await page.press(dir === 'ltr' ? '{ArrowLeft}{ArrowLeft}' : '{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(el('#tabriz'));
  });

  it('goes to what is typed', async () => {
    const page = await Page.open(Host);
    el('#tehran').focus();
    await page.press('tab');
    expect(document.activeElement).toBe(el('#tabriz'));
    expect(page.host.value()).toBeNull();
  });

  it('does not choose a disabled option', async () => {
    const page = await Page.open(Host);
    el('#yazd').focus();
    await page.press(' ');
    el('#yazd').click();
    await page.settle();
    expect(page.host.value()).toBeNull();
  });

  it.each(['readonly', 'disabled'] as const)('changes nothing while %s', async (input) => {
    const page = await Page.open(Host, (host) => {
      host.value.set('tehran');
      host[input].set(true);
    });
    el('#shiraz').click();
    el('#shiraz').focus();
    await page.press(' ');
    expect(page.host.value()).toBe('tehran');
    expect(chosen()).toEqual(['tehran']);
    expect(el('#shiraz').classList.contains('disabled')).toBe(input === 'disabled');
  });

  it('works in a reactive form', async () => {
    const page = await Page.open(ReactiveHost);
    const { city } = page.host;
    expect(chosen()).toEqual(['shiraz']);
    expect(city.dirty).toBe(false);
    await page.click('#tehran');
    expect([city.value, city.dirty, city.touched]).toEqual(['tehran', true, false]);
    (document.activeElement as HTMLElement).blur();
    expect(city.touched).toBe(true);
    await page.click('#tehran');
    expect(city.hasError('required')).toBe(true);
    city.reset('tabriz');
    city.disable();
    await page.settle();
    expect(chosen()).toEqual(['tabriz']);
    expect(el('#list').ariaDisabled).toBe('true');
    city.enable();
    await page.settle();
    expect(el('#list').ariaDisabled).toBe('false');
  });

  it.each([
    ['ngModel', ModelHost],
    ['a signal form', SignalHost],
  ])('works with %s', async (_, type) => {
    const page = await Page.open<ModelHost | SignalHost>(type);
    expect(chosen()).toEqual(['shiraz']);
    await page.click('#tehran');
    expect(page.host.city()).toBe('tehran');
    page.host.city.set('tabriz');
    await page.settle();
    expect(chosen()).toEqual(['tabriz']);
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    await Page.open(Host, (host) => host.value.set('shiraz'));
    await expectAccessible();
  });
});
