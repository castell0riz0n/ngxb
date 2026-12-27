import { Component, ElementRef, PLATFORM_ID, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { el, Page, parkMouse } from '../../../testing/dom';
import {
  BsAutoFocus,
  BsClickOutside,
  BsDebounceClick,
  BsElementSize,
  BsIntersection,
  BsLazyImg,
  BsLongPress,
  BsNumericOnly,
  BsResizeObserver,
  BsScrollShadow,
  BsTrim,
} from './public-api';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const PICTURE =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="20" height="10"/%3E';

describe('BsClickOutside', () => {
  @Component({
    imports: [BsClickOutside],
    template: `
      <button id="toggle" #toggle>Open</button>
      <button id="other" class="keep">Other</button>
      <div
        id="panel"
        style="padding: 2rem"
        [ignoreElements]="[toggle, '.keep-me']"
        (bsClickOutside)="count = count + 1"
      >
        @if (hasLink()) {
          <button id="gone" (click)="hasLink.set(false)">Goes away</button>
        }
      </div>
      <p id="far">Far</p>
      <p class="keep-me"><b id="deep">Kept</b></p>
    `,
  })
  class Panel {
    readonly hasLink = signal(true);
    count = 0;
  }

  it('counts what is outside, and not what was taken away inside', async () => {
    const page = await Page.open(Panel);
    for (const inside of ['#gone', '#panel', '#toggle', '#deep']) await page.click(inside);
    expect(page.host.count).toBe(0);
    await page.click('#far');
    await page.click('#other');
    expect(page.host.count).toBe(2);
    page.fixture.destroy();
    document.body.click();
    expect(page.host.count).toBe(2);
  });

  it('does not count a choice of text that ends outside', async () => {
    const page = await Page.open(Panel);
    await userEvent.dragAndDrop(el('#panel'), el('#far'));
    expect(page.host.count).toBe(0);
  });
});

describe('BsDebounceClick', () => {
  @Component({
    imports: [BsDebounceClick, FormsModule],
    template: `
      <form (ngSubmit)="sent = sent + 1">
        <input id="name" name="name" aria-label="Name" />
        <button id="send" bsDebounceClick debounceTime="150" (click)="clicks = clicks + 1">
          Send
        </button>
      </form>
      <button id="save" type="button" (bsDebounceClick)="saves = saves + 1">Save</button>
    `,
  })
  class Form {
    sent = 0;
    clicks = 0;
    saves = 0;
  }

  it('sends a form once, also with the keyboard', async () => {
    const page = await Page.open(Form);
    await userEvent.dblClick(el('#send'));
    el('#send').click();
    expect([page.host.sent, page.host.clicks]).toEqual([1, 1]);
    await wait(200);
    await userEvent.type(el('#name'), 'a{Enter}{Enter}');
    expect([page.host.sent, page.host.clicks]).toEqual([2, 2]);
  });

  it('can be the listener itself', async () => {
    const page = await Page.open(Form);
    await userEvent.dblClick(el('#save'));
    expect(page.host.saves).toBe(1);
  });
});

describe('BsLongPress', () => {
  @Component({
    imports: [BsLongPress],
    template: `
      <button id="item" pressTime="80" (bsLongPress)="long = long + 1" (click)="short = short + 1">
        Item
      </button>
    `,
  })
  class Item {
    long = 0;
    short = 0;
  }
  const send = (type: string, x = 0, pointerType = 'touch') =>
    el('#item').dispatchEvent(
      new PointerEvent(type, { bubbles: true, isPrimary: true, clientX: x, pointerType }),
    );

  it('is one or the other', async () => {
    const page = await Page.open(Item);
    await page.click('#item');
    expect([page.host.long, page.host.short]).toEqual([0, 1]);
    send('pointerdown');
    await wait(120);
    send('pointerup');
    el('#item').click();
    expect([page.host.long, page.host.short]).toEqual([1, 1]);
    send('pointerdown');
    await wait(120);
    send('pointerup');
    await wait(80);
    // Such as of a screen reader.
    el('#item').click();
    expect([page.host.long, page.host.short]).toEqual([2, 2]);
  });

  it('ends when the finger moves, or goes', async () => {
    const page = await Page.open(Item);
    send('pointerdown');
    send('pointermove', 30);
    await wait(120);
    send('pointerdown');
    send('pointercancel');
    await wait(120);
    expect(page.host.long).toBe(0);
    send('pointerdown');
    send('pointermove', 5);
    await wait(120);
    expect(page.host.long).toBe(1);
  });

  it('works with the space bar', async () => {
    const page = await Page.open(Item);
    el('#item').focus();
    await userEvent.keyboard('[Space>]');
    await wait(120);
    await userEvent.keyboard('[/Space]');
    expect([page.host.long, page.host.short]).toEqual([1, 0]);
    await userEvent.keyboard('[Space]');
    expect([page.host.long, page.host.short]).toEqual([1, 1]);
  });
});

describe('BsAutoFocus', () => {
  @Component({
    imports: [BsAutoFocus],
    template: `
      <input id="first" aria-label="First" />
      @if (isOpen()) {
        <input id="new" aria-label="New" value="text" bsAutoFocus focusSelect />
      }
      <input id="late" aria-label="Late" focusDelay="30" [bsAutoFocus]="isLate()" />
    `,
  })
  class Fields {
    readonly isOpen = signal(false);
    readonly isLate = signal(false);
  }

  it('comes with the element, or with the condition', async () => {
    const page = await Page.open(Fields);
    await wait(50);
    expect(document.activeElement).toBe(document.body);
    page.host.isOpen.set(true);
    await vi.waitFor(() => expect(document.activeElement).toBe(el('#new')));
    expect(getSelection()!.toString() || el<HTMLInputElement>('#new').selectionEnd).toBeTruthy();
    page.host.isLate.set(true);
    await vi.waitFor(() => expect(document.activeElement).toBe(el('#late')));
  });
});

describe('BsTrim', () => {
  @Component({
    imports: [BsTrim, FormField, ReactiveFormsModule, FormsModule],
    template: `
      <input id="now" aria-label="Now" bsTrim [formControl]="now" />
      <textarea id="later" aria-label="Later" bsTrim [formControl]="later"></textarea>
      <input id="signal" aria-label="Signal" bsTrim [formField]="fields.name" />
      <form (submit)="$event.preventDefault(); sent = field.value">
        <input id="sent" aria-label="Sent" #field bsTrim />
      </form>
      <input id="model" aria-label="Model" name="m" bsTrim [(ngModel)]="model" />
    `,
  })
  class Form {
    readonly now = new FormControl('');
    readonly later = new FormControl('', { updateOn: 'blur' });
    model = '';
    readonly value = signal({ name: '' });
    readonly fields = form(this.value);
    sent = '';
  }

  it('trims before Enter sends the form', async () => {
    const page = await Page.open(Form);
    await userEvent.type(el('#sent'), ' e {Enter}');
    expect(page.host.sent).toBe('e');
  });

  it('trims for every kind of form', async () => {
    const page = await Page.open(Form);
    await userEvent.type(el('#now'), '  a b ');
    expect(page.host.now.value).toBe('  a b ');
    await userEvent.type(el('#later'), ' c ');
    expect(page.host.now.value).toBe('a b');
    await userEvent.type(el('#model'), ' d ');
    expect(page.host.later.value).toBe('c');
    await userEvent.type(el('#signal'), ' f ');
    expect(page.host.model).toBe('d');
    el('#signal').blur();
    expect(page.host.value().name).toBe('f');
    expect(el<HTMLInputElement>('#now').value).toBe('a b');
  });
});

describe('BsNumericOnly', () => {
  @Component({
    imports: [BsNumericOnly, ReactiveFormsModule],
    template: `
      <input
        id="field"
        aria-label="Number"
        bsNumericOnly
        [allowDecimal]="decimal()"
        [allowNegative]="negative()"
        [formControl]="control"
      />
    `,
  })
  class Field {
    readonly decimal = signal(false);
    readonly negative = signal(false);
    readonly control = new FormControl('');
  }

  async function type(text: string, { locale = 'en', decimal = false, negative = false } = {}) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideBsConfig({ locale })] });
    const page = await Page.open(Field, (host) => {
      host.decimal.set(decimal);
      host.negative.set(negative);
    });
    await userEvent.type(el('#field'), text);
    expect(el<HTMLInputElement>('#field').value).toBe(page.host.control.value);
    return page.host.control.value;
  }

  it.each([
    ['a1b2-3.4', {}, '1234'],
    ['۱۲x٣', {}, '۱۲٣'],
    ['1.2.3', { decimal: true }, '1.23'],
    ['1,5', { decimal: true, locale: 'de' }, '1,5'],
    ['1.5', { decimal: true, locale: 'de' }, '15'],
    ['۱٫۵', { decimal: true, locale: 'fa' }, '۱٫۵'],
    ['-1-2', { negative: true }, '-12'],
  ])('%s with %j is %s', async (text, options, value) => {
    expect(await type(text, options)).toBe(value);
  });

  it('keeps the caret, and cleans what is pasted', async () => {
    await type('1234');
    const field = el<HTMLInputElement>('#field');
    field.setSelectionRange(2, 2);
    await userEvent.keyboard('x');
    expect([field.value, field.selectionStart]).toEqual(['1234', 2]);
    document.execCommand('insertText', false, ' 5-6 ');
    expect([field.value, field.selectionStart]).toEqual(['125634', 4]);
    expect(field.inputMode).toBe('numeric');
  });
});

describe('observers', () => {
  @Component({
    imports: [BsIntersection, BsResizeObserver],
    template: `
      <div #box id="box" style="height: 100px; overflow: auto">
        <div style="height: 300px"></div>
        <p
          id="end"
          #it="bsIntersection"
          [root]="box"
          [once]="once()"
          (bsIntersection)="seen.push($event.isIntersecting)"
        >
          {{ it.isIntersecting() ? 'here' : 'away' }}
        </p>
      </div>
      <div
        id="size"
        style="height: 20px; padding: 5px"
        [style.width.px]="width()"
        [throttleTime]="throttle()"
        [debounceTime]="debounce()"
        (bsResizeObserver)="sizes.push($event)"
      ></div>
    `,
  })
  class Boxes {
    readonly once = signal(false);
    readonly width = signal(100);
    readonly throttle = signal(0);
    readonly debounce = signal(0);
    readonly seen: boolean[] = [];
    readonly sizes: BsElementSize[] = [];
    readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  }

  it('BsIntersection tells when it comes and goes', async () => {
    const page = await Page.open(Boxes);
    await vi.waitFor(() => expect(page.host.seen).toEqual([false]));
    el('#box').scrollTop = 500;
    await vi.waitFor(() => expect(el('#end').textContent.trim()).toBe('here'));
    el('#box').scrollTop = 0;
    await vi.waitFor(() => expect(page.host.seen).toEqual([false, true, false]));
    page.host.once.set(true);
    await page.settle();
    el('#box').scrollTop = 500;
    await vi.waitFor(() => expect(page.host.seen.at(-1)).toBe(true));
    const { length } = page.host.seen;
    el('#box').scrollTop = 0;
    await wait(100);
    expect(page.host.seen.length).toBe(length);
  });

  async function grow(page: Page<Boxes>) {
    await vi.waitFor(() => expect(page.host.sizes.length).toBe(1));
    for (const width of [110, 120, 130]) {
      page.host.width.set(width);
      await page.settle();
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
    }
  }

  it('BsResizeObserver tells the size', async () => {
    const page = await Page.open(Boxes);
    await grow(page);
    await vi.waitFor(() => expect(page.host.sizes.length).toBe(4));
    const { width, height } = page.host.sizes[3];
    const isBorderBox = getComputedStyle(el('#size')).boxSizing === 'border-box';
    expect([width, height]).toEqual(isBorderBox ? [120, 10] : [130, 20]);
  });

  it.each(['throttle', 'debounce'] as const)('less often with %s', async (kind) => {
    const page = await Page.open(Boxes, (host) => host[kind].set(400));
    await grow(page);
    expect(page.host.sizes.length).toBe(1);
    await vi.waitFor(() => expect(page.host.sizes.length).toBe(2));
    expect(page.host.sizes[1].entry.target.clientWidth).toBeGreaterThanOrEqual(130);
    await wait(450);
    expect(page.host.sizes.length).toBe(2);
  });
});

describe.each(['ltr', 'rtl'] as const)('BsScrollShadow in %s', (dir) => {
  @Component({
    imports: [BsScrollShadow],
    template: `
      <div id="area" bsScrollShadow style="width: 100px; height: 100px; overflow: auto">
        <div id="inside" [style.width.px]="size()" [style.height.px]="size()"></div>
        @if (hasMore()) {
          <div style="height: 200px"></div>
        }
      </div>
    `,
  })
  class Area {
    readonly size = signal(50);
    readonly hasMore = signal(false);
  }
  const edges = () => [...el('#area').classList].map((name) => name.replace('ngxb-shadow-', ''));
  beforeEach(() => (document.documentElement.dir = dir));
  afterEach(() => (document.documentElement.dir = ''));

  it('shows where there is more', async () => {
    const page = await Page.open(Area);
    expect(edges()).toEqual([]);
    page.host.hasMore.set(true);
    await vi.waitFor(() => expect(edges()).toEqual(['bottom']));
    page.host.size.set(300);
    await vi.waitFor(() => expect(edges()).toEqual(['bottom', 'end']));
    const side = dir === 'rtl' ? '8px 0px' : '-8px 0px';
    expect(getComputedStyle(el('#area')).boxShadow).toContain(side);
    el('#area').scrollTo({ left: dir === 'rtl' ? -1000 : 1000, top: 50 });
    await vi.waitFor(() => expect(edges().sort()).toEqual(['bottom', 'start', 'top']));
  });
});

describe('BsLazyImg', () => {
  @Component({
    imports: [BsLazyImg],
    template: `
      <img
        id="picture"
        alt="A picture"
        width="20"
        height="10"
        #it="bsLazyImg"
        [placeholder]="placeholder"
        [fallback]="fallback()"
        [bsLazyImg]="address()"
        (error)="errors = errors + 1"
      />
      <output>{{ it.status() }}</output>
    `,
  })
  class Picture {
    readonly address = signal(PICTURE);
    readonly fallback = signal<string | undefined>(undefined);
    readonly placeholder = `data:image/svg+xml,"x`;
    errors = 0;
  }
  const status = () => el('output').textContent;
  const picture = () => el<HTMLImageElement>('#picture');

  it('shows the placeholder until it is there', async () => {
    const page = await Page.open(Picture, (host) => host.address.set('data:image/png,broken'));
    page.host.address.set(PICTURE);
    await vi.waitFor(() => expect(status()).toBe('loaded'));
    expect(picture().loading).toBe('lazy');
    expect(picture().style.background).toBe('');
  });

  it('has a fallback, and does not try for ever when it fails too', async () => {
    const page = await Page.open(Picture, (host) => {
      host.address.set('data:image/png,broken');
      host.fallback.set(PICTURE);
    });
    await vi.waitFor(() => expect(picture().src).toBe(PICTURE));
    await vi.waitFor(() => expect(picture().style.background).toBe(''));
    expect(status()).toBe('failed');
    page.host.fallback.set('data:image/png,broken2');
    page.host.address.set('data:image/png,broken3');
    await wait(150);
    expect(page.host.errors).toBe(3);
    page.host.address.set(PICTURE);
    await vi.waitFor(() => expect(status()).toBe('loaded'));
  });
});

it('nothing listens on a server', async () => {
  const listen = vi.spyOn(document, 'addEventListener');
  TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
  @Component({
    imports: [BsClickOutside, BsLongPress],
    template: `<p (bsClickOutside)="(0)" (bsLongPress)="(0)">Text</p>`,
  })
  class Text {}
  await Page.open(Text);
  expect(listen.mock.calls.filter(([type]) => /^pointer/.test(type))).toEqual([]);
  vi.restoreAllMocks();
  await parkMouse();
});
