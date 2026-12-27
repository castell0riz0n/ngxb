import { Component, effect, signal, viewChild } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { form, FormField, required } from '@angular/forms/signals';
import { provideBsConfig } from '@whiteink/ngxb';
import { BsDialog } from '@whiteink/ngxb/dialog';
import { TestBed } from '@angular/core/testing';
import { page as browser, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsCombobox, BsOption } from './public-api';

interface City {
  id: number;
  name: string;
  closed?: boolean;
}

const CITIES: City[] = [
  { id: 1, name: 'Isfahan' },
  { id: 2, name: 'Shiraz' },
  { id: 3, name: 'Qom', closed: true },
  { id: 4, name: 'Yazd' },
];

@Component({
  imports: [BsCombobox],
  template: `
    <h1>Trip</h1>
    <label for="city">City</label>
    <bs-combobox
      inputId="city"
      [options]="cities()"
      [optionLabel]="label"
      [optionValue]="id"
      [optionDisabled]="closed"
      [search]="search()"
      [filter]="filter()"
      [loading]="loading()"
      [disabled]="disabled()"
      [showInvalid]="invalid()"
      placeholder="Choose a city"
      [(value)]="city"
      (searchChange)="searches.push($event)"
    />
    <button id="after" class="btn-outline theme-secondary">After</button>
  `,
})
class One {
  readonly cities = signal(CITIES);
  readonly city = signal<number | null>(null);
  readonly search = signal(false);
  readonly filter = signal<false | undefined>(undefined);
  readonly loading = signal(false);
  readonly disabled = signal(false);
  readonly invalid = signal(false);
  readonly searches: string[] = [];
  readonly label = (city: City) => city.name;
  readonly id = (city: City) => city.id;
  readonly closed = (city: City) => !!city.closed;
}

@Component({
  imports: [BsCombobox],
  template: `
    <h1>Tags</h1>
    <bs-combobox
      aria-label="Tags"
      multiple
      [options]="options()"
      [allowCustom]="allowCustom()"
      [maxItems]="maxItems()"
      [(value)]="tags"
    />
    <button id="after" class="btn-outline theme-secondary">After</button>
  `,
})
class Several {
  readonly options = signal(['Art', 'Food', 'Music']);
  readonly tags = signal<string[]>([]);
  readonly allowCustom = signal(false);
  readonly maxItems = signal<number | undefined>(undefined);
}

const control = () => el<HTMLInputElement>('[role=combobox]');
const menu = () => el('.menu');
const options = () =>
  [...document.querySelectorAll<HTMLElement>('.menu.show [role=option]')].map((option) =>
    option.textContent!.trim(),
  );
const option = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[role=option]')].find(
    (element) => element.textContent!.trim() === name,
  )!;
const active = () => {
  const id = control().getAttribute('aria-activedescendant');
  return id === null ? null : document.getElementById(id)!.textContent!.trim();
};
const isOpen = () => control().ariaExpanded === 'true';
const chips = () => [...document.querySelectorAll('.chip')].map((chip) => chip.textContent!.trim());
const status = () => el('[role=status]').textContent!.trim();
const focused = () => document.activeElement?.textContent?.trim();

beforeEach(async () => {
  await browser.viewport(1000, 700);
});
afterEach(() => {
  document.documentElement.dir = '';
  document.documentElement.removeAttribute('data-bs-theme');
});

describe('bs-combobox as a button', () => {
  it('shows the placeholder, then the label of the value', async () => {
    const page = await Page.open(One);
    expect(control().tagName).toBe('BUTTON');
    expect(el('.combobox-value').textContent).toBe('Choose a city');
    expect(el('.combobox-value').classList).toContain('combobox-placeholder');
    page.host.city.set(2);
    await page.settle();
    expect(el('.combobox-value').textContent).toBe('Shiraz');
    expect(el('.combobox-value').classList).not.toContain('combobox-placeholder');
  });

  it('opens with a click, and takes the option that is clicked', async () => {
    const page = await Page.open(One);
    await page.click(control());
    expect(isOpen()).toBe(true);
    expect(options()).toEqual(['Isfahan', 'Shiraz', 'Qom', 'Yazd']);
    expect(menu().offsetWidth).toBeCloseTo(control().offsetWidth, 0);
    await page.click(option('Yazd'));
    expect(page.host.city()).toBe(4);
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(control());
    await vi.waitFor(() => expect(menu().matches(':popover-open')).toBe(false));
    await vi.waitFor(() => expect(document.querySelector('[role=option]')).toBeNull());
  });

  it('closes with a second click', async () => {
    const page = await Page.open(One);
    // Its text, since Safari takes focus away with a press on that too.
    await page.click(el('.combobox-value'));
    expect(isOpen()).toBe(true);
    await page.click(el('.combobox-value'));
    expect(isOpen()).toBe(false);
  });

  it('is used with the keyboard while focus stays on it', async () => {
    const page = await Page.open(One);
    control().focus();
    await page.press('{ArrowDown}');
    expect(isOpen()).toBe(true);
    const seen = [active()];
    for (const key of [
      '{ArrowDown}',
      '{ArrowDown}',
      '{ArrowDown}',
      '{ArrowUp}',
      '{Home}',
      '{End}',
    ]) {
      await page.press(key);
      seen.push(active());
    }
    // Qom is disabled.
    expect(seen).toEqual(['Isfahan', 'Shiraz', 'Yazd', 'Isfahan', 'Yazd', 'Isfahan', 'Yazd']);
    expect(document.activeElement).toBe(control());
    await page.press('{Enter}');
    expect(page.host.city()).toBe(4);
    expect(isOpen()).toBe(false);

    await page.press(' ');
    expect(active()).toBe('Yazd');
    await page.press('{ArrowUp}');
    await page.press(' ');
    expect(page.host.city()).toBe(2);
  });

  it('closes with Escape and Tab without choosing', async () => {
    const page = await Page.open(One);
    control().focus();
    await page.press('{ArrowDown}');
    await page.press('{Escape}');
    expect(isOpen()).toBe(false);
    await page.press('{ArrowUp}');
    expect(active()).toBe('Yazd');
    await page.press('{Tab}');
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(el('#after'));
    expect(page.host.city()).toBeNull();
  });

  it('leaves with Tab from a list that is long enough to scroll', async () => {
    const page = await Page.open(One, (host) =>
      host.cities.set(Array.from({ length: 40 }, (_, id) => ({ id, name: `City ${id}` }))),
    );
    await page.click(control());
    expect(menu().scrollHeight).toBeGreaterThan(menu().clientHeight);
    await page.press('{Tab}');
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(el('#after'));
  });

  it('closes, although an effect has opened it', async () => {
    @Component({
      imports: [BsCombobox],
      template: `<bs-combobox aria-label="City" [options]="['Yazd']" />`,
    })
    class Opening {
      readonly isNew = signal(true);
      private readonly combobox = viewChild.required(BsCombobox);
      constructor() {
        effect(() => {
          if (this.isNew()) this.combobox().open();
        });
      }
    }
    const page = await Page.open(Opening);
    expect(isOpen()).toBe(true);
    control().focus();
    await page.press('{Escape}');
    expect(isOpen()).toBe(false);
  });

  it('closes with a press elsewhere', async () => {
    const page = await Page.open(One);
    await page.click(control());
    await page.clickAt(900, 600);
    expect(isOpen()).toBe(false);
  });

  it('cannot choose a disabled option, or open while disabled', async () => {
    const page = await Page.open(One);
    await page.click(control());
    option('Qom').click();
    await page.settle();
    expect(page.host.city()).toBeNull();
    expect(option('Qom').ariaDisabled).toBe('true');
    page.host.disabled.set(true);
    await page.settle();
    expect(isOpen()).toBe(false);
    expect(control().disabled).toBe(true);
    page.host.disabled.set(false);
    await page.settle();
    expect(isOpen()).toBe(false);
  });

  it('tells screen readers what it is', async () => {
    const page = await Page.open(One, (host) => {
      host.city.set(2);
      host.invalid.set(true);
    });
    expect(control().getAttribute('aria-controls')).toBe(menu().id);
    expect(control().getAttribute('aria-haspopup')).toBe('listbox');
    expect(control().getAttribute('aria-invalid')).toBe('true');
    expect(control().classList).toContain('is-invalid');
    await page.click(control());
    expect(menu().role).toBe('listbox');
    expect(menu().ariaLabel).toBe('City');
    expect(option('Shiraz').ariaSelected).toBe('true');
    expect(option('Yazd').ariaSelected).toBe('false');
  });
});

describe('bs-combobox with a search', () => {
  const start = (setup: (host: One) => void = () => {}) =>
    Page.open(One, (host) => {
      host.search.set(true);
      setup(host);
    });

  it('filters while you type, and takes the option on Enter', async () => {
    const page = await start();
    expect(control().tagName).toBe('INPUT');
    expect(control().placeholder).toBe('Choose a city');
    control().focus();
    expect(isOpen()).toBe(false);
    await page.press('Z');
    expect(options()).toEqual(['Shiraz', 'Yazd']);
    expect(active()).toBeNull();
    await page.press('{ArrowDown}{Enter}');
    expect(page.host.city()).toBe(2);
    expect(control().value).toBe('Shiraz');
    expect(page.host.searches).toEqual(['Z', '']);
  });

  it('shows everything when it is opened again', async () => {
    const page = await start((host) => host.city.set(2));
    await page.click(control());
    expect(options()).toHaveLength(4);
    expect(active()).toBe('Shiraz');
  });

  it('keeps the value while you type, and shows it again when you leave', async () => {
    const page = await start((host) => host.city.set(2));
    control().focus();
    await page.press('{End}x');
    expect(control().value).toBe('Shirazx');
    expect(page.host.city()).toBe(2);
    await page.press('{Tab}');
    expect(control().value).toBe('Shiraz');
    expect(page.host.city()).toBe(2);
  });

  it('has no value once the text is empty', async () => {
    const page = await start((host) => host.city.set(2));
    await userEvent.clear(control());
    await page.settle();
    expect(page.host.city()).toBeNull();
    expect(options()).toHaveLength(4);
  });

  it('says when nothing is found', async () => {
    const page = await start();
    control().focus();
    await page.press('xyz');
    expect(isOpen()).toBe(true);
    expect(el('.combobox-no-results').textContent).toContain('No results');
    expect(el('.combobox-no-results').ariaHidden).toBe('true');
    expect(status()).toBe('No results');
    await expectAccessible();
  });

  it('works with options that arrive later', async () => {
    const page = await start((host) => {
      host.filter.set(false);
      host.city.set(2);
    });
    // The label must stay, though its option does not.
    page.host.cities.set([]);
    page.host.loading.set(true);
    await page.settle();
    expect(control().value).toBe('Shiraz');
    await page.click(control());
    expect(isOpen()).toBe(true);
    expect(menu().ariaBusy).toBe('true');
    expect(status()).toBe('Loading…');
    page.host.loading.set(false);
    page.host.cities.set([CITIES[0], CITIES[3]]);
    await page.settle();
    expect(options()).toEqual(['Isfahan', 'Yazd']);
    await page.press('{ArrowDown}{ArrowDown}');
    expect(active()).toBe('Yazd');
    page.host.cities.set([CITIES[3], CITIES[0]]);
    await page.settle();
    expect(active()).toBe('Yazd');
  });

  it('waits until a word has been composed', async () => {
    const page = await start();
    control().focus();
    control().value = 'ya';
    control().dispatchEvent(new InputEvent('input', { isComposing: true, bubbles: true }));
    await page.settle();
    expect(page.host.searches).toEqual([]);
    control().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    await page.settle();
    expect(options()).toEqual(['Yazd']);
    await page.press('{ArrowDown}');
    // Safari ends the composing first, and then only the old key code tells.
    for (const how of [{ isComposing: true }, { keyCode: 229 }]) {
      control().dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, ...how }),
      );
      await page.settle();
      expect(page.host.city()).toBeNull();
    }
  });
});

describe('bs-combobox with several values', () => {
  it('shows a chip for each, and stays open', async () => {
    const page = await Page.open(Several);
    await page.click(control());
    expect(menu().ariaMultiSelectable).toBe('true');
    await page.click(option('Food'));
    await page.click(option('Art'));
    expect(page.host.tags()).toEqual(['Food', 'Art']);
    expect(chips()).toEqual(['Food', 'Art']);
    expect(isOpen()).toBe(true);
    await page.click(option('Food'));
    expect(page.host.tags()).toEqual(['Art']);
    expect(document.activeElement).toBe(control());
  });

  it('clears the text after each choice', async () => {
    const page = await Page.open(Several);
    control().focus();
    await page.press('mu{ArrowDown}{Enter}');
    expect(control().value).toBe('');
    expect(options()).toHaveLength(3);
    await page.press('fo{Tab}');
    expect(control().value).toBe('');
    expect(page.host.tags()).toEqual(['Music']);
  });

  it('removes a chip with its button, and says so', async () => {
    const page = await Page.open(Several, (host) => host.tags.set(['Art', 'Food']));
    const button = el('.chip-dismiss');
    expect(button.ariaLabel).toBe('Remove Art');
    await page.click(button);
    expect(page.host.tags()).toEqual(['Food']);
    expect(status()).toBe('Art removed');
    expect(document.activeElement).toBe(control());
  });

  it.each<['ltr' | 'rtl', string, string]>([
    ['ltr', '{ArrowLeft}', '{ArrowRight}'],
    ['rtl', '{ArrowRight}', '{ArrowLeft}'],
  ])('moves through the chips with the keyboard in %s', async (dir, previous, next) => {
    document.documentElement.dir = dir;
    const page = await Page.open(Several, (host) => host.tags.set(['Art', 'Food', 'Music']));
    control().focus();
    await page.press('{Backspace}');
    expect(focused()).toBe('Music');
    expect(page.host.tags()).toHaveLength(3);
    await page.press(next);
    expect(document.activeElement).toBe(control());
    await page.press(previous + previous);
    expect(focused()).toBe('Food');
    await page.press('{Delete}');
    expect(page.host.tags()).toEqual(['Art', 'Music']);
    expect(focused()).toBe('Music');
    await page.press('{Backspace}');
    expect(focused()).toBe('Art');
    await page.press('{Home}{Escape}');
    expect(document.activeElement).toBe(control());
    await page.press('{Backspace}{Backspace}');
    expect(page.host.tags()).toEqual([]);
    expect(document.activeElement).toBe(control());
  });

  it('leaves the arrows to the text while there is some', async () => {
    const page = await Page.open(Several, (host) => host.tags.set(['Art']));
    control().focus();
    await page.press('ab{ArrowLeft}');
    expect(document.activeElement).toBe(control());
    await page.press('{Backspace}');
    expect(control().value).toBe('b');
  });

  it('takes no more than maxItems', async () => {
    const page = await Page.open(Several, (host) => {
      host.maxItems.set(2);
      host.tags.set(['Art', 'Food']);
    });
    await page.click(control());
    expect(option('Music').ariaDisabled).toBe('true');
    expect(option('Art').ariaDisabled).toBe('false');
    expect(status()).toBe('No more than 2');
    option('Music').click();
    await page.click(option('Art'));
    expect(page.host.tags()).toEqual(['Food']);
    expect(option('Music').ariaDisabled).toBe('false');
  });

  it('opens with a press beside the chips', async () => {
    const page = await Page.open(Several, (host) => host.tags.set(['Art']));
    const { right, top } = el('.combobox-control').getBoundingClientRect();
    await page.clickAt(right - 3, top + 3);
    expect(isOpen()).toBe(true);
    expect(document.activeElement).toBe(control());
  });
});

describe('bs-combobox with values of your own', () => {
  it('takes the text on Enter, once', async () => {
    const page = await Page.open(Several, (host) => {
      host.allowCustom.set(true);
      host.options.set([]);
    });
    await page.click(control());
    expect(isOpen()).toBe(false);
    await page.press(' new {Enter}new{Enter}');
    expect(page.host.tags()).toEqual(['new']);
    expect(chips()).toEqual(['new']);
    expect(control().value).toBe('');
  });

  it('takes the text when you leave, if there is only one value', async () => {
    @Component({
      imports: [BsCombobox],
      template: `<bs-combobox aria-label="City" allowCustom [options]="['Yazd']" [(value)]="city" />
        <button>After</button>`,
    })
    class Custom {
      readonly city = signal<string | null>(null);
    }
    const page = await Page.open(Custom);
    control().focus();
    await page.press('Qom{Tab}');
    expect(page.host.city()).toBe('Qom');
    expect(control().value).toBe('Qom');
  });

  it('closes when the text is what is already chosen', async () => {
    @Component({
      imports: [BsCombobox],
      template: `<bs-combobox
        aria-label="City"
        allowCustom
        [options]="['Qom', 'Yazd']"
        value="Qom"
      />`,
    })
    class Chosen {}
    const page = await Page.open(Chosen);
    await page.click(control());
    await userEvent.fill(control(), 'Qom');
    await page.settle();
    expect(isOpen()).toBe(true);
    await page.press('{Enter}');
    expect(isOpen()).toBe(false);
    expect(control().value).toBe('Qom');
  });

  it('does not open by itself after it was disabled', async () => {
    @Component({
      imports: [BsCombobox],
      template: `<bs-combobox
        aria-label="City"
        allowCustom
        [options]="options()"
        [disabled]="isOff()"
      />`,
    })
    class Switching {
      readonly isOff = signal(false);
      readonly options = signal(['Yazd']);
    }
    const page = await Page.open(Switching);
    await page.click(control());
    await userEvent.fill(control(), 'Qom');
    await page.settle();
    expect(isOpen()).toBe(false);
    page.host.isOff.set(true);
    await page.settle();
    page.host.options.set(['Qom']);
    page.host.isOff.set(false);
    await page.settle();
    expect(isOpen()).toBe(false);
  });
});

describe('bs-combobox in', () => {
  it('a reactive form', async () => {
    @Component({
      imports: [BsCombobox, ReactiveFormsModule],
      template: `<bs-combobox aria-label="City" search [options]="cities" [formControl]="city" />
        <button id="after" class="btn-outline theme-secondary">After</button>`,
    })
    class Reactive {
      readonly cities = ['Qom', 'Yazd'];
      readonly city = new FormControl<string | null>('Qom');
    }
    const page = await Page.open(Reactive);
    expect(control().value).toBe('Qom');
    await page.click(control());
    await page.click(option('Yazd'));
    expect(page.host.city.value).toBe('Yazd');
    expect(page.host.city.touched).toBe(false);
    await page.press('x');
    page.host.city.reset();
    await page.settle();
    expect(control().value).toBe('');
    await page.press('{Tab}');
    expect(page.host.city.touched).toBe(true);
    page.host.city.disable();
    await page.settle();
    expect(control().disabled).toBe(true);
  });

  it('a form that has not changed', async () => {
    @Component({
      imports: [BsCombobox, ReactiveFormsModule],
      template: `<bs-combobox aria-label="City" [options]="['Qom']" [formControl]="city" />`,
    })
    class Unchanged {
      readonly city = new FormControl('Qom');
    }
    const page = await Page.open(Unchanged);
    await page.click(control());
    await page.click(option('Qom'));
    expect(isOpen()).toBe(false);
    expect(page.host.city.dirty).toBe(false);
  });

  it('a template-driven form', async () => {
    @Component({
      imports: [BsCombobox, FormsModule],
      template: `<bs-combobox aria-label="Tags" multiple [options]="tags" [(ngModel)]="chosen" />`,
    })
    class Template {
      readonly tags = ['Art', 'Food'];
      readonly chosen = signal<string[]>(['Art']);
    }
    const page = await Page.open(Template);
    expect(chips()).toEqual(['Art']);
    await page.click(control());
    await page.click(option('Food'));
    expect(page.host.chosen()).toEqual(['Art', 'Food']);
  });

  it('a signal form', async () => {
    @Component({
      imports: [BsCombobox, FormField],
      template: `<bs-combobox aria-label="City" [options]="cities" [formField]="fields.city" />
        <button id="after" class="btn-outline theme-secondary">After</button>`,
    })
    class Signals {
      readonly cities = ['Qom', 'Yazd'];
      readonly model = signal<{ city: string | null }>({ city: null });
      readonly fields = form(this.model, (path) => required(path.city));
    }
    const page = await Page.open(Signals);
    expect(page.host.fields.city().valid()).toBe(false);
    await page.click(control());
    await page.click(option('Yazd'));
    expect(page.host.model().city).toBe('Yazd');
    expect(page.host.fields.city().valid()).toBe(true);
    await page.press('{Tab}');
    expect(page.host.fields.city().touched()).toBe(true);
  });

  it('a dialog: Escape closes the options first', async () => {
    @Component({
      imports: [BsCombobox, BsDialog],
      template: `<dialog bsDialog aria-label="Trip" [(open)]="open">
        <bs-combobox aria-label="City" [options]="['Qom']" />
      </dialog>`,
    })
    class InDialog {
      readonly open = signal(true);
    }
    const page = await Page.open(InDialog);
    await page.click(control());
    await page.press('{Escape}');
    expect(isOpen()).toBe(false);
    expect(page.host.open()).toBe(true);
    await page.press('{Escape}');
    expect(page.host.open()).toBe(false);
  });
});

describe('bs-combobox', () => {
  it('draws options with your template', async () => {
    @Component({
      imports: [BsCombobox, BsOption],
      template: `<bs-combobox aria-label="City" search [options]="cities" value="Qom">
        <ng-template [bsOption]="cities" let-city let-query="query" let-selected="selected">
          <b>{{ city.slice(0) }}{{ selected ? '!' : '' }}{{ query }}</b>
        </ng-template>
      </bs-combobox>`,
    })
    class Templated {
      readonly cities = ['Qom', 'Yazd'];
    }
    const page = await Page.open(Templated);
    await page.click(control());
    expect(options()).toEqual(['Qom!', 'Yazd']);
    await page.press('{Control>}a{/Control}ya');
    expect(options()).toEqual(['Yazdya']);
  });

  it('speaks your language', async () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ combobox: { labels: { noResults: 'هیچ' } } })],
    });
    const page = await Page.open(One, (host) => host.search.set(true));
    control().focus();
    await page.press('xyz');
    expect(status()).toBe('هیچ');
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    const one = await Page.open(One, (host) => host.city.set(2));
    await one.click(control());
    await expectAccessible();
    one.fixture.destroy();
    const several = await Page.open(Several, (host) => host.tags.set(['Art', 'Food']));
    await several.click(control());
    await expectAccessible();
  });

  it('uses the class names of Bootstrap', () => {
    expect(styledClasses(/^(combobox|chip)/)).toEqual(
      expect.arrayContaining([
        'chip',
        'chip-dismiss',
        'combobox-caret',
        'combobox-control',
        'combobox-input',
        'combobox-no-results',
        'combobox-placeholder',
        'combobox-toggle',
        'combobox-value',
      ]),
    );
    expect(styledClasses(/^menu-item/)).toContain('menu-item-check');
  });
});
