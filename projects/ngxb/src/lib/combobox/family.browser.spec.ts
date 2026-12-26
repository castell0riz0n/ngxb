import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideBsConfig } from '@whiteink/ngxb';
import { TestBed } from '@angular/core/testing';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import {
  BsCombobox,
  BsComboboxEmpty,
  BsComboboxLoading,
  BsComboboxTrigger,
  BsHighlight,
  BsOption,
  BsOptionGroup,
} from './public-api';

interface City {
  id: number;
  name: string;
  land: string;
}

const CITIES: City[] = [
  { id: 1, name: 'Tehran', land: 'Iran' },
  { id: 2, name: 'Berlin', land: 'Germany' },
  { id: 3, name: 'Shiraz', land: 'Iran' },
  { id: 4, name: 'Bonn', land: 'Germany' },
];

@Component({
  imports: [BsCombobox],
  template: `
    <h1>Text</h1>
    <label for="city">City</label>
    <div [dir]="dir()">
      <bs-select
        inputId="city"
        placeholder="Choose"
        [options]="cities"
        [optionLabel]="name"
        [optionValue]="id"
        [optionDisabled]="isOff"
        [groupBy]="groupBy()"
        [search]="search()"
        [clearable]="clearable()"
        [disabled]="disabled()"
        [(value)]="value"
        (searchChange)="searches.push($event)"
      />
    </div>
    <button id="after" class="btn-outline">After</button>
  `,
})
class SelectHost {
  readonly cities = CITIES;
  readonly name = (city: City) => city.name;
  readonly id = (city: City) => city.id;
  readonly isOff = (city: City) => city.name === 'Bonn';
  readonly groupBy = signal<((city: City) => string) | undefined>(undefined);
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly search = signal(false);
  readonly clearable = signal(false);
  readonly disabled = signal(false);
  readonly value = signal<number | null>(null);
  readonly searches: string[] = [];
}

@Component({
  imports: [BsCombobox],
  template: `
    <h1>Text</h1>
    <label for="cities">Cities</label>
    <div [dir]="dir()">
      <bs-multiselect
        inputId="cities"
        placeholder="Choose"
        [options]="cities"
        [optionLabel]="name"
        [optionValue]="id"
        [optionDisabled]="isOff"
        [search]="search()"
        [clearable]="true"
        [maxChips]="maxChips()"
        [maxItems]="maxItems()"
        [(value)]="value"
      />
    </div>
  `,
})
class MultiHost {
  readonly cities = CITIES;
  readonly name = (city: City) => city.name;
  readonly id = (city: City) => city.id;
  readonly isOff = (city: City) => city.name === 'Bonn';
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly search = signal(false);
  readonly maxChips = signal<number | undefined>(undefined);
  readonly maxItems = signal<number | undefined>(undefined);
  readonly value = signal<number[]>([]);
}

@Component({
  imports: [BsCombobox, ReactiveFormsModule],
  template: `
    <h1>Text</h1>
    <label for="street">Street</label>
    <bs-autocomplete
      inputId="street"
      [options]="streets"
      [optionLabel]="name"
      [formControl]="street"
      [loading]="loading()"
      [clearable]="true"
    />
    <button id="after" class="btn-outline">After</button>
  `,
})
class TextHost {
  readonly streets = [{ name: 'Main Street' }, { name: 'Station Road' }];
  readonly name = (street: { name: string }) => street.name;
  readonly loading = signal(false);
  readonly street = new FormControl('');
}

@Component({
  imports: [BsCombobox],
  template: `<bs-tags-input aria-label="Tags" [clearable]="true" [(value)]="tags" />`,
})
class TagsHost {
  readonly tags = signal<string[]>(['red']);
}

@Component({
  imports: [BsCombobox, BsComboboxTrigger, BsHighlight, BsOption, BsOptionGroup],
  template: `
    <bs-multiselect
      search
      inputId="cities"
      aria-label="Cities"
      [options]="cities"
      [optionLabel]="name"
      [groupBy]="land"
      [(value)]="value"
    >
      <ng-template [bsComboboxTrigger]="cities" let-chosen
        >{{ chosen.length }} from {{ chosen[0].land }}</ng-template
      >
      <ng-template bsOptionGroup let-group>In {{ group }}</ng-template>
      <ng-template [bsOption]="cities" let-city let-query="query">
        <b [bsHighlight]="city.name" [query]="query"></b>
      </ng-template>
    </bs-multiselect>
  `,
})
class TemplateHost {
  readonly cities = CITIES;
  readonly name = (city: City) => city.name;
  readonly land = (city: City) => city.land;
  readonly value = signal<City[]>([]);
}

const control = (id = 'city') => el<HTMLInputElement>(`#${id}`);
const menu = () => el('.menu');
const isOpen = () => menu().matches(':popover-open') && menu().classList.contains('show');
const field = () => el<HTMLInputElement>('.combobox-search-input');
const options = () =>
  [...document.querySelectorAll<HTMLElement>('[role=option]')].map((o) => o.textContent!.trim());
const option = (text: string) =>
  [...document.querySelectorAll<HTMLElement>('[role=option]')].find(
    (element) => element.textContent!.trim() === text,
  )!;
const active = () => el('.menu-item.active')?.textContent?.trim();
const chips = () => [...document.querySelectorAll('.chip')].map((chip) => chip.textContent!.trim());
const clear = () => el('.btn-close');

describe('bs-select', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('is a button, like bs-combobox', async () => {
    const page = await Page.open(SelectHost);
    expect(control().className).toBe('combobox-toggle form-control');
    expect(control().textContent!.trim()).toBe('Choose');
    await page.click('#city');
    await page.press('{ArrowDown}');
    await page.press('{Enter}');
    expect(page.host.value()).toBe(1);
    expect(control().textContent!.trim()).toBe('Tehran');
    expect(isOpen()).toBe(false);
  });

  it('searches in the menu, and gives focus back', async () => {
    const page = await Page.open(SelectHost, (host) => host.search.set(true));
    expect(control().getAttribute('aria-haspopup')).toBe('dialog');
    await page.click('#city');
    expect(document.activeElement).toBe(field());
    expect(menu().role).toBe('dialog');
    await page.press('shi');
    expect(options()).toEqual(['Shiraz']);
    await page.press('{ArrowDown}');
    expect(field().getAttribute('aria-activedescendant')).toBe(option('Shiraz').id);
    expect(field().getAttribute('aria-controls')).toBe(option('Shiraz').parentElement!.id);
    await page.press('{Enter}');
    expect(page.host.value()).toBe(3);
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(control());
    expect(page.host.searches).toEqual(['s', 'sh', 'shi', '']);
    // The old text is gone, and emptying the field takes nothing away.
    await page.press('{ArrowDown}');
    await vi.waitFor(() => expect(options().length).toBe(4));
    expect(field().value).toBe('');
    await page.press('x');
    expect(isOpen()).toBe(true);
    expect(el('.combobox-no-results').textContent!.trim()).toBe('No results');
    await page.press('{Backspace}');
    expect(page.host.value()).toBe(3);
    await page.press('{Escape}');
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(control());
  });

  it('keeps focus in the field during a press on it, and closes with one elsewhere', async () => {
    const page = await Page.open(SelectHost, (host) => host.search.set(true));
    await page.click('#city');
    await page.click(field());
    expect(document.activeElement).toBe(field());
    expect(isOpen()).toBe(true);
    // The browser may put the caret where the press was, but a press on an option takes no focus.
    const press = (element: Element) =>
      element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    expect([press(field()), press(option('Tehran'))]).toEqual([true, false]);
    await page.click('h1');
    expect(isOpen()).toBe(false);
  });

  it('forgets an old search when it closes', async () => {
    const page = await Page.open(SelectHost, (host) => host.search.set(true));
    await page.click('#city');
    await page.press('shi');
    await page.press('{Escape}');
    expect(page.host.searches.at(-1)).toBe('');
    await page.press('{ArrowDown}');
    await vi.waitFor(() => expect(options().length).toBe(4));
    expect(field().value).toBe('');
  });

  it('puts options in groups', async () => {
    const page = await Page.open(SelectHost, (host) => host.groupBy.set((city) => city.land));
    await page.click('#city');
    const groups = [...document.querySelectorAll('[role=group]')];
    expect(groups.map((group) => group.ariaLabel)).toEqual(['Iran', 'Germany']);
    expect(groups[0].querySelector('.menu-header')!.textContent!.trim()).toBe('Iran');
    expect(options()).toEqual(['Tehran', 'Shiraz', 'Berlin', 'Bonn']);
    const seen = [];
    for (let index = 0; index < 4; index++) {
      await page.press('{ArrowDown}');
      seen.push(active());
      expect(control().getAttribute('aria-activedescendant')).toBe(el('.menu-item.active').id);
    }
    expect(seen).toEqual(['Tehran', 'Shiraz', 'Berlin', 'Tehran']);
  });

  it('can be cleared', async () => {
    const page = await Page.open(SelectHost, (host) => host.clearable.set(true));
    expect(clear()).toBeNull();
    page.host.value.set(1);
    await page.settle();
    expect(clear().ariaLabel).toBe('Clear');
    expect(clear().closest('.combobox-toggle')).toBeNull();
    page.host.disabled.set(true);
    await page.settle();
    expect(clear()).toBeNull();
    page.host.disabled.set(false);
    await page.settle();
    await page.click(clear());
    expect(page.host.value()).toBeNull();
    expect(clear()).toBeNull();
    expect(document.activeElement).toBe(control());
    expect(isOpen()).toBe(false);
  });

  it.each(['ltr', 'rtl'] as const)('has room for the clear button, %s', async (dir) => {
    await Page.open(SelectHost, (host) => {
      host.dir.set(dir);
      host.clearable.set(true);
      host.value.set(1);
    });
    const button = clear().getBoundingClientRect();
    const caret = el('.combobox-caret').getBoundingClientRect();
    const outer = control().getBoundingClientRect();
    if (dir === 'ltr') expect(button.left).toBeGreaterThanOrEqual(caret.right);
    else expect(button.right).toBeLessThanOrEqual(caret.left);
    expect(button.left).toBeGreaterThan(outer.left);
    expect(button.right).toBeLessThan(outer.right);
    expect((button.top + button.bottom) / 2).toBeCloseTo((outer.top + outer.bottom) / 2, 0);
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    const page = await Page.open(SelectHost, (host) => {
      host.search.set(true);
      host.clearable.set(true);
      host.value.set(1);
      host.groupBy.set((city) => city.land);
    });
    await expectAccessible();
    await page.click('#city');
    await expectAccessible();
  });
});

describe('bs-multiselect', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('keeps its check boxes when a form around it is reset', async () => {
    @Component({
      imports: [BsCombobox],
      template: `<form>
        <bs-multiselect inputId="x" [options]="['a', 'b']" [value]="['a']" />
      </form>`,
    })
    class Forms {}
    const page = await Page.open(Forms);
    await page.click('#x');
    // The first one chooses all.
    const boxes = () => [...document.querySelectorAll<HTMLInputElement>('.check')];
    expect(boxes().map(({ checked }) => checked)).toEqual([false, true, false]);
    el<HTMLFormElement>('form').reset();
    await page.settle();
    expect(boxes().map(({ checked }) => checked)).toEqual([false, true, false]);
  });

  it('shows chips beside a button, and a box for each option', async () => {
    const page = await Page.open(MultiHost);
    expect(control('cities').localName).toBe('button');
    expect(control('cities').textContent!.trim()).toBe('Choose');
    await page.click('#cities');
    await page.click(option('Berlin'));
    await page.click(option('Tehran'));
    expect(isOpen()).toBe(true);
    expect(page.host.value()).toEqual([2, 1]);
    expect(chips()).toEqual(['Berlin', 'Tehran']);
    expect(option('Berlin').querySelector('input')!.checked).toBe(true);
    expect(option('Shiraz').querySelector('input')!.checked).toBe(false);
    expect(option('Berlin').querySelector('.menu-item-check')).toBeNull();
    // What a screen reader reads as the value.
    expect(control('cities').textContent!.trim()).toBe('Berlin, Tehran');
    await page.click('.chip-dismiss');
    expect(page.host.value()).toEqual([1]);
  });

  describe.each(['ltr', 'rtl'] as const)('%s, its arrow', (dir) => {
    @Component({
      imports: [BsCombobox],
      template: `
        <div [dir]="dir" style="inline-size: 16rem">
          <bs-multiselect
            aria-label="Days"
            [clearable]="clearable()"
            [options]="options"
            [value]="value()"
          />
          <bs-tags-input aria-label="Tags" clearable [value]="value()" />
          <bs-combobox
            aria-label="All"
            multiple
            search
            clearable
            [options]="options"
            [value]="value()"
          />
        </div>
      `,
    })
    class Host {
      readonly dir = dir;
      readonly options = Array.from({ length: 12 }, (_, index) =>
        // One is too long for a line.
        index === 5 ? 'A very long name '.repeat(5) : `Option ${index + 1}`,
      );
      readonly value = signal<string[]>([]);
      readonly clearable = signal(true);
    }

    const isClear = (chip: Element, button: DOMRect) => {
      const { left, right } = chip.getBoundingClientRect();
      return dir === 'ltr' ? right < button.left : left > button.right;
    };

    it.each(['bs-tags-input', 'bs-combobox'])('%s has only a button to clear it', async (tag) => {
      const page = await Page.open(Host, ({ options, value }) => value.set(options));
      await page.settle();
      const button = el(`${tag} > .btn-close`).getBoundingClientRect();
      const box = el(`${tag} .combobox-control`).getBoundingClientRect();
      expect(button.top + button.height / 2).toBeCloseTo(box.top + box.height / 2, 0);
      const chips = [...document.querySelectorAll(`${tag} .chip`)];
      expect(chips.filter((chip) => !isClear(chip, button))).toEqual([]);
      expect(chips).toHaveLength(12);
    });

    it.each([true, false])('stays in the middle, clear of the chips, clearable %s', async (on) => {
      const page = await Page.open(Host, (host) => host.clearable.set(on));
      const measure = async (count: number, clearable = on && count > 0) => {
        const { options, value } = page.fixture.componentInstance;
        value.set(options.slice(0, count));
        await page.settle();
        const control = el('bs-multiselect .combobox-control');
        const box = control.getBoundingClientRect();
        const arrow = el('.combobox-caret').getBoundingClientRect();
        const elements = [...control.querySelectorAll('.chip')];
        const chips = elements.map((chip) => chip.getBoundingClientRect());
        // A press beside the chips lands on the button, wherever it is.
        expect(el('.combobox-toggle').getBoundingClientRect().height).toBeCloseTo(
          box.height - 2,
          0,
        );
        const buttons = clearable
          ? [arrow, el('bs-multiselect > .btn-close').getBoundingClientRect()]
          : [arrow];
        for (const button of buttons) {
          expect(button.top + button.height / 2).toBeCloseTo(box.top + box.height / 2, 0);
          expect(elements.filter((chip) => !isClear(chip, button))).toEqual([]);
        }
        return {
          lines: new Set(chips.map((chip) => chip.top)).size,
          below: box.bottom - Math.max(...chips.map((chip) => chip.bottom)),
          end: dir === 'ltr' ? box.right - arrow.right : arrow.left - box.left,
        };
      };
      await measure(0);
      const one = await measure(1);
      expect(one.lines).toBe(1);
      for (let count = 2; count <= 12; count++) {
        const many = await measure(count);
        expect(many.end).toBeCloseTo(one.end, 0);
        // No empty line below the last chip.
        expect(many.below).toBeCloseTo(one.below, 0);
        if (count === 12) expect(many.lines).toBeGreaterThan(3);
      }
    });
  });

  it('opens with a press beside the chips, and closes with a second one', async () => {
    const page = await Page.open(MultiHost, (host) => host.value.set([1]));
    await page.click('#cities');
    expect(isOpen()).toBe(true);
    await page.click('#cities');
    expect(isOpen()).toBe(false);
  });

  it.each([
    ['ltr', 'ArrowLeft', 'ArrowRight'],
    ['rtl', 'ArrowRight', 'ArrowLeft'],
  ] as const)('reaches the chips with the arrows, %s', async (dir, back, on) => {
    const page = await Page.open(MultiHost, (host) => {
      host.dir.set(dir);
      host.value.set([1, 2]);
    });
    control('cities').focus();
    await page.press(`{${back}}`);
    expect(document.activeElement?.ariaLabel).toBe('Berlin');
    await page.press(`{${on}}`);
    expect(document.activeElement).toBe(control('cities'));
    await page.press('{Backspace}');
    await page.press('{Backspace}');
    expect(page.host.value()).toEqual([1]);
  });

  it.each(['ltr', 'rtl'] as const)('has room for the clear button, %s', async (dir) => {
    await Page.open(MultiHost, (host) => {
      host.dir.set(dir);
      host.value.set([1]);
    });
    const button = clear().getBoundingClientRect();
    const caret = el('.combobox-caret').getBoundingClientRect();
    if (dir === 'ltr') expect(button.left).toBeGreaterThanOrEqual(caret.right);
    else expect(button.right).toBeLessThanOrEqual(caret.left);
  });

  it('chooses all that is found and not disabled, and lets go of them again', async () => {
    const page = await Page.open(MultiHost, (host) => {
      host.search.set(true);
      host.value.set([3]);
    });
    await page.click('#cities');
    expect(options()[0]).toBe('Select all');
    expect(option('Select all').ariaSelected).toBe('false');
    await page.press('e');
    expect(options()).toEqual(['Select all', 'Tehran', 'Berlin']);
    await page.press('{ArrowDown}');
    expect(active()).toBe('Select all');
    await page.press('{Enter}');
    expect(page.host.value()).toEqual([3, 1, 2]);
    expect(option('Select all').ariaSelected).toBe('true');
    // Those that the search has hidden stay as they are.
    await page.click(option('Select all'));
    expect(page.host.value()).toEqual([3]);
    await page.press('x');
    expect(options()).toEqual([]);
    page.host.maxItems.set(2);
    await page.press('{Backspace}');
    expect(options()).not.toContain('Select all');
  });

  it('shows no more chips than maxChips, and how many are left', async () => {
    const page = await Page.open(MultiHost, (host) => {
      host.maxChips.set(1);
      host.value.set([1, 2, 3]);
    });
    expect(chips()).toEqual(['Tehran', '+2 more']);
    page.host.value.set([1]);
    await page.settle();
    expect(chips()).toEqual(['Tehran']);
  });

  it('clears all but the disabled ones', async () => {
    const page = await Page.open(MultiHost, (host) => host.value.set([1, 4, 2]));
    await page.click(clear());
    expect(page.host.value()).toEqual([4]);
    expect(clear()).toBeNull();
  });

  it('draws the value, the groups and the options with your templates', async () => {
    const page = await Page.open(TemplateHost, (host) => host.value.set([CITIES[1], CITIES[3]]));
    expect(control('cities').textContent!.trim()).toBe('2 from Germany');
    expect(chips()).toEqual([]);
    await page.click('#cities');
    expect(el('.menu-header').textContent!.trim()).toBe('In Iran');
    await page.press('ber');
    expect(el('mark').textContent).toBe('Ber');
    expect(el('b').textContent).toBe('Berlin');
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    const page = await Page.open(MultiHost, (host) => {
      host.value.set([1, 2, 3]);
      host.maxChips.set(2);
    });
    await expectAccessible();
    await page.click('#cities');
    await expectAccessible();
  });
});

describe('bs-autocomplete', () => {
  it('has the text as its value, letter by letter', async () => {
    const page = await Page.open(TextHost);
    await page.click('#street');
    await page.press('st');
    expect(page.host.street.value).toBe('st');
    expect(options()).toEqual(['Main Street', 'Station Road']);
    expect(el('mark').textContent).toBe('St');
    await page.press('{ArrowDown}');
    await page.press('{Enter}');
    expect(page.host.street.value).toBe('Main Street');
    expect(control('street').value).toBe('Main Street');
    expect(isOpen()).toBe(false);
    await page.press(' 5');
    expect(page.host.street.value).toBe('Main Street 5');
    await page.click('#after');
    expect(page.host.street.value).toBe('Main Street 5');
    expect(control('street').value).toBe('Main Street 5');
    await page.click(clear());
    expect(page.host.street.value).toBe('');
    expect(control('street').value).toBe('');
    expect(clear()).toBeNull();
    page.host.street.setValue('Elsewhere');
    await page.settle();
    expect(control('street').value).toBe('Elsewhere');
  });

  it('says that it is loading', async () => {
    const page = await Page.open(TextHost, (host) => host.loading.set(true));
    await page.click('#street');
    await page.press('x');
    expect(el('.combobox-no-results').textContent!.trim()).toBe('Loading…');
  });
});

describe('bs-tags-input', () => {
  it('shows its value again after a form has been reset', async () => {
    @Component({
      imports: [BsCombobox],
      template: `<form>
        <bs-autocomplete inputId="text" [options]="['a', 'b']" value="a" />
        <button type="reset">Reset</button>
      </form>`,
    })
    class Forms {}
    const page = await Page.open(Forms);
    await page.click('[type=reset]');
    await new Promise((resolve) => setTimeout(resolve));
    expect(el<HTMLInputElement>('#text').value).toBe('a');
  });

  it('takes any text without options', async () => {
    const page = await Page.open(TagsHost);
    await page.click('input');
    await page.press('blue{Enter}');
    expect(page.host.tags()).toEqual(['red', 'blue']);
    expect(isOpen()).toBe(false);
    await page.click(clear());
    expect(page.host.tags()).toEqual([]);
  });
});

it('speaks your language', async () => {
  TestBed.configureTestingModule({
    providers: [
      provideBsConfig({
        combobox: {
          labels: { clear: 'پاک کردن', selectAll: 'همه', more: (n) => `${n}+`, search: 'جستجو' },
        },
      }),
    ],
  });
  const page = await Page.open(MultiHost, (host) => {
    host.search.set(true);
    host.maxChips.set(1);
    host.value.set([1, 2]);
  });
  await page.click('#cities');
  expect(chips()[1]).toBe('1+');
  expect(options()[0]).toBe('همه');
  expect(field().placeholder).toBe('جستجو');
  expect(clear().ariaLabel).toBe('پاک کردن');
});

@Component({
  imports: [BsCombobox, BsComboboxEmpty, BsComboboxLoading],
  template: `
    <label for="land">Land</label>
    <bs-select inputId="land" search [options]="[]" [loading]="loading()">
      <ng-template bsComboboxEmpty let-query
        ><b>No “{{ query }}”</b></ng-template
      >
      <ng-template bsComboboxLoading><i>One moment</i></ng-template>
    </bs-select>
    <label for="city">City</label>
    <bs-autocomplete inputId="city" [options]="[]" [loading]="true">
      <ng-template bsComboboxLoading><u>Asking</u></ng-template>
    </bs-autocomplete>
  `,
})
class EmptyHost {
  readonly loading = signal(false);
}

it('has places for what stands there when nothing is found, or not yet', async () => {
  const page = await Page.open(EmptyHost);
  await page.click('#land');
  await page.press('xy');
  expect(el('.combobox-no-results b').textContent).toBe('No “xy”');
  expect(el('[role=status]').textContent).toContain('No results');
  page.host.loading.set(true);
  await page.settle();
  expect(el('.combobox-no-results').textContent!.trim()).toBe('One moment');
  await expectAccessible();
  await page.press('{Escape}');
  await page.click('#city');
  await page.press('o');
  expect(el('.combobox-no-results u').textContent).toBe('Asking');
});
