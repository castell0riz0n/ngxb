import { Component, effect, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsDelay, BsPlacement, BsTriggers, provideBsConfig } from '@whiteink/ngxb';
import { BsDialog } from '@whiteink/ngxb/dialog';
import { page as browser, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, expectVisibleArrow, Page, styledClasses } from '../../../testing/dom';
import { BsTooltip } from './public-api';

@Component({
  imports: [BsTooltip],
  template: `
    <p id="help">Help</p>
    <button id="before" class="btn-outline" tabindex="0">Before</button>
    <div style="margin: 200px 300px">
      @if (exists()) {
        <button
          id="host"
          class="btn-outline"
          tabindex="0"
          aria-describedby="help"
          #tip="bsTooltip"
          [bsTooltip]="text() ?? rich"
          [placement]="placement()"
          [triggers]="triggers()"
          [delay]="delay()"
          [animation]="animation()"
          [disableTooltip]="disabled()"
          [disabled]="buttonDisabled()"
          tooltipClass="custom other"
          (shown)="log.push('shown')"
          (hidden)="log.push('hidden')"
        >
          Save
        </button>
      }
    </div>
    <ng-template #rich
      ><b id="count">{{ count() }}</b> <a id="link" href="#x">more</a></ng-template
    >
    <button id="after" class="btn-outline" tabindex="0">After</button>
  `,
})
class Host {
  readonly exists = signal(true);
  readonly text = signal<string | undefined>('Saves the trip');
  readonly placement = signal<BsPlacement | undefined>(undefined);
  readonly triggers = signal<BsTriggers | undefined>(undefined);
  readonly delay = signal<BsDelay | undefined>(undefined);
  readonly animation = signal<boolean | undefined>(undefined);
  readonly disabled = signal(false);
  readonly buttonDisabled = signal(false);
  readonly count = signal(1);
  readonly log: string[] = [];
}

const { innerWidth: width, innerHeight: height } = window;
const tip = () => document.querySelector<HTMLElement>('.tooltip.show');
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const mouse = (target: Element, type: 'mouseenter' | 'mouseleave') =>
  target.dispatchEvent(new MouseEvent(type));
const gone = () => vi.waitFor(() => expect(document.querySelector('.tooltip')).toBeNull());

describe('[bsTooltip]', () => {
  beforeEach(async () => {
    await browser.viewport(1000, 700);
  });
  afterEach(() => {
    document.documentElement.dir = '';
    document.documentElement.removeAttribute('data-bs-theme');
  });
  afterAll(() => browser.viewport(width, height));

  /** Opens it with the keyboard. */
  const start = async (setup: (host: Host) => void = () => {}) => {
    const page = await Page.open(Host, setup);
    el('#host').focus();
    await page.settle();
    return page;
  };

  it('describes its element while it is shown', async () => {
    const page = await Page.open(Host);
    expect(document.querySelector('.tooltip')).toBeNull();

    el('#host').focus();
    await page.settle();
    expect(tip()?.textContent).toBe('Saves the trip');
    expect(tip()?.getAttribute('role')).toBe('tooltip');
    expect(tip()?.matches(':popover-open')).toBe(true);
    expect(el('#host').getAttribute('aria-describedby')).toBe(`help ${tip()?.id}`);
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));

    el('#after').focus();
    await page.settle();
    expect(tip()).toBeNull();
    expect(el('#host').getAttribute('aria-describedby')).toBe('help');
    await gone();
    expect(page.host.log).toEqual(['shown', 'hidden']);
  });

  it('looks as Bootstrap wants, without the style of a browser popover', async () => {
    await start();
    const style = getComputedStyle(tip()!);
    expect(style.borderTopWidth).toBe('0px');
    expect(style.paddingTop).toBe('0px');
    expect(style.marginTop).toBe('0px');
    expect(style.overflow).toBe('visible');
    expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(tip()!.classList.contains('custom')).toBe(true);
    expect(tip()!.classList.contains('other')).toBe(true);
  });

  it('stays until it has faded out', async () => {
    const page = await start();
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    const element = tip()!;
    el('#after').focus();
    await page.settle();
    expect(element.isConnected).toBe(true);
    expect(element.inert).toBe(true);
    expect(Number(getComputedStyle(element).opacity)).toBeGreaterThan(0);
    expect(page.host.log).toEqual(['shown']);
    await gone();
  });

  it('comes and goes at once without animation', async () => {
    const page = await start((host) => host.animation.set(false));
    expect(getComputedStyle(tip()!).opacity).toBe('0.95');
    el('#after').focus();
    await page.settle();
    expect(document.querySelector('.tooltip')).toBeNull();
  });

  it.each<[BsPlacement | undefined, 'ltr' | 'rtl', string]>([
    [undefined, 'ltr', 'top'],
    ['bottom', 'ltr', 'bottom'],
    ['start', 'ltr', 'left'],
    ['end', 'ltr', 'right'],
    ['start', 'rtl', 'right'],
    ['end', 'rtl', 'left'],
  ])('at %s in %s points at its element', async (placement, dir, physical) => {
    document.documentElement.dir = dir;
    await start((host) => host.placement.set(placement));
    expect(tip()!.getAttribute('data-bs-placement')).toBe(physical);
    const box = tip()!.getBoundingClientRect();
    const host = el('#host').getBoundingClientRect();
    const arrow = tip()!.querySelector('.tooltip-arrow')!.getBoundingClientRect();
    const gap = {
      top: host.top - box.bottom,
      bottom: box.top - host.bottom,
      left: host.left - box.right,
      right: box.left - host.right,
    }[physical];
    expect(gap).toBeCloseTo(6, 0);
    expectVisibleArrow(tip()!.querySelector('.tooltip-arrow')!, physical);
    if (physical === 'top' || physical === 'bottom') {
      expect(arrow.x + arrow.width / 2).toBeCloseTo(host.x + host.width / 2, 0);
      expect(physical === 'top' ? arrow.top - box.bottom : arrow.bottom - box.top).toBeCloseTo(0);
    } else {
      expect(arrow.y + arrow.height / 2).toBeCloseTo(host.y + host.height / 2, 0);
      expect(physical === 'left' ? arrow.left - box.right : arrow.right - box.left).toBeCloseTo(0);
    }
  });

  it('keeps the arrow on the tip when the element is at the edge of the window', async () => {
    const page = await Page.open(Host);
    el('#host').style.cssText = 'position: fixed; left: 0; top: 300px; width: 4px; padding: 0';
    el('#host').focus();
    await page.settle();
    const box = tip()!.getBoundingClientRect();
    const arrow = tip()!.querySelector('.tooltip-arrow')!.getBoundingClientRect();
    expect(arrow.left).toBeGreaterThanOrEqual(box.left + 7);
  });

  it('opens under the mouse and closes after it', async () => {
    const page = await Page.open(Host);
    await userEvent.hover(el('#host'));
    await page.settle();
    expect(tip()).not.toBeNull();
    await userEvent.hover(el('#after'));
    await vi.waitFor(() => expect(tip()).toBeNull());
  });

  it('lets the mouse cross the gap and stay on the tip', async () => {
    const page = await Page.open(Host, (host) => host.text.set(undefined));
    mouse(el('#host'), 'mouseenter');
    await page.settle();
    mouse(el('#host'), 'mouseleave');
    await wait(50);
    mouse(tip()!, 'mouseenter');
    await wait(200);
    expect(tip()).not.toBeNull();
    mouse(tip()!, 'mouseleave');
    await vi.waitFor(() => expect(tip()).toBeNull());
  });

  it('stays while either the mouse or focus is there', async () => {
    const page = await start();
    mouse(el('#host'), 'mouseenter');
    mouse(el('#host'), 'mouseleave');
    await wait(150);
    expect(tip()).not.toBeNull();
    mouse(el('#host'), 'mouseenter');
    el('#after').focus();
    await page.settle();
    expect(tip()).not.toBeNull();
  });

  it('stays while its contents are used, and closes with a press outside', async () => {
    const page = await start((host) => {
      host.text.set(undefined);
      host.triggers.set('focus');
    });
    await page.click('#count');
    expect(tip()).not.toBeNull();
    el('#link').focus();
    await page.settle();
    expect(tip()).not.toBeNull();
    await page.clickAt(5, 690);
    await vi.waitFor(() => expect(tip()).toBeNull());
  });

  it('waits as long as it is told', async () => {
    await start((host) => host.delay.set({ show: 200, hide: 200 }));
    expect(tip()).toBeNull();
    await wait(100);
    expect(tip()).toBeNull();
    await vi.waitFor(() => expect(tip()).not.toBeNull());
    el('#after').focus();
    await wait(100);
    expect(tip()).not.toBeNull();
    await vi.waitFor(() => expect(tip()).toBeNull());
  });

  it('does not open once the reason is gone', async () => {
    await start((host) => host.delay.set(100));
    el('#after').focus();
    await wait(200);
    expect(document.querySelector('.tooltip')).toBeNull();
  });

  it('closes with Escape, wherever focus is, and stays closed', async () => {
    const page = await Page.open(Host);
    el('#after').focus();
    mouse(el('#host'), 'mouseenter');
    await page.settle();
    await page.press('{Escape}');
    expect(tip()).toBeNull();
    expect(document.activeElement).toBe(el('#after'));
    await gone();
  });

  it('takes focus back from its contents without opening again', async () => {
    const page = await start((host) => host.text.set(undefined));
    el('#link').focus();
    await page.press('{Escape}');
    expect(document.activeElement).toBe(el('#host'));
    expect(tip()).toBeNull();
    await gone();
  });

  it('can be kept open with a click', async () => {
    const page = await Page.open(Host, (host) => host.triggers.set('hover click'));
    mouse(el('#host'), 'mouseenter');
    el('#host').click();
    mouse(el('#host'), 'mouseleave');
    await wait(200);
    expect(tip()).not.toBeNull();
    el('#host').click();
    await page.settle();
    expect(tip()).toBeNull();
  });

  it('opens with a click when asked to', async () => {
    const page = await Page.open(Host, (host) => host.triggers.set('click'));
    el('#host').focus();
    mouse(el('#host'), 'mouseenter');
    await page.settle();
    expect(tip()).toBeNull();
    await page.click('#host');
    expect(tip()).not.toBeNull();
    await page.click('#host');
    expect(tip()).toBeNull();
  });

  it('only obeys code when it is manual', async () => {
    const page = await Page.open(Host, (host) => host.triggers.set('manual'));
    await page.click('#host');
    expect(tip()).toBeNull();
    const directive = page.fixture.debugElement
      .query((node) => node.nativeElement.id === 'host')
      .injector.get(BsTooltip);
    directive.toggle();
    await page.settle();
    expect(directive.isOpen()).toBe(true);
    expect(tip()).not.toBeNull();
    await page.clickAt(5, 690);
    expect(tip()).not.toBeNull();
    directive.toggle();
    expect(directive.isOpen()).toBe(false);
    await page.settle();
    expect(tip()).toBeNull();
  });

  it('never shows without contents or while it is disabled', async () => {
    const page = await start((host) => host.text.set(''));
    expect(tip()).toBeNull();
    for (const [off, on] of [
      [() => page.host.text.set(''), () => page.host.text.set('Text')],
      [() => page.host.disabled.set(true), () => page.host.text.set('Text')],
    ]) {
      el('#after').focus();
      on();
      await page.settle();
      el('#host').focus();
      await page.settle();
      expect(tip()).not.toBeNull();
      off();
      await page.settle();
      expect(tip()).toBeNull();
    }
  });

  it('leaves the disabled property to the button', async () => {
    await Page.open(Host, (host) => host.buttonDisabled.set(true));
    expect(el<HTMLButtonElement>('#host').disabled).toBe(true);
  });

  it('shows a template, and keeps it current', async () => {
    const page = await start((host) => host.text.set(undefined));
    expect(el('#count').textContent).toBe('1');
    page.host.count.set(2);
    await page.settle();
    expect(el('#count').textContent).toBe('2');
    page.host.text.set('Text');
    await page.settle();
    expect(tip()!.textContent).toBe('Text');
  });

  it('may be opened again while it is closing', async () => {
    const page = await start();
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    // Or a busy browser has closed it before it is opened again.
    tip()!.style.transitionDuration = '10s';
    el('#after').focus();
    await page.settle();
    el('#host').focus();
    await page.settle();
    await wait(300);
    expect(document.querySelectorAll('.tooltip')).toHaveLength(1);
    expect(tip()).not.toBeNull();
    expect(page.host.log).not.toContain('hidden');
  });

  it('goes with its element, and leaves nothing behind', async () => {
    const added: string[] = [];
    const spies = [document, window].map((target) => {
      const add = vi.spyOn(target, 'addEventListener');
      const remove = vi.spyOn(target, 'removeEventListener');
      return { add, remove };
    });
    const page = await start();
    expect(tip()).not.toBeNull();
    page.host.exists.set(false);
    await page.settle();
    expect(document.querySelector('.tooltip')).toBeNull();
    for (const { add, remove } of spies) {
      const removed = remove.mock.calls.map(([type, listener]) => ({ type, listener }));
      for (const [type, listener] of add.mock.calls) {
        if (!['keydown', 'pointerdown', 'scroll', 'resize'].includes(type)) continue;
        added.push(type);
        expect(removed).toContainEqual({ type, listener });
      }
    }
    expect(added.sort()).toEqual(['keydown', 'pointerdown', 'resize', 'scroll']);
    vi.restoreAllMocks();
  });

  it('takes its defaults from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({ tooltip: { placement: 'bottom', triggers: 'click', animation: false } }),
      ],
    });
    const page = await start();
    expect(tip()).toBeNull();
    await page.click('#host');
    expect(tip()!.getAttribute('data-bs-placement')).toBe('bottom');
    expect(tip()!.classList.contains('tooltip-instant')).toBe(true);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    const page = await start();
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    await expectAccessible();
  });

  it('only uses classes that Bootstrap has', () => {
    expect(styledClasses(/^(bs-)?tooltip/)).toEqual([
      'bs-tooltip-auto',
      'bs-tooltip-bottom',
      'bs-tooltip-end',
      'bs-tooltip-start',
      'bs-tooltip-top',
      'tooltip',
      'tooltip-arrow',
      'tooltip-inner',
      'tooltip-instant',
    ]);
  });
});

@Component({
  imports: [BsTooltip, BsDialog],
  template: `
    @if (exists()) {
      <div class="btn-toolbar" id="toolbar">
        <div class="btn-group" id="group">
          <button class="btn-solid">One</button>
          <button class="btn-solid" id="grouped" tabindex="0" bsTooltip="Two of two">Two</button>
        </div>
      </div>
    }
    <div class="btn-group">
      <div id="popup" popover="manual" style="display: block">
        <button class="btn-solid" id="in-popup" tabindex="0" bsTooltip="In a popup">Popup</button>
      </div>
    </div>
    <div class="input-group" id="input-group">
      <input class="form-control" aria-label="Price" />
      <button class="btn-solid" id="in-input" tabindex="0" bsTooltip="Euro">€</button>
    </div>
    <svg width="40" height="40">
      <circle id="dot" cx="20" cy="20" r="9" tabindex="0" bsTooltip="Dot" />
    </svg>
    <div class="btn-group">
      <dialog bsDialog aria-label="Dialog" [(open)]="open">
        <button class="btn-solid" id="in-dialog" tabindex="0" bsTooltip="Inside">Inside</button>
      </dialog>
    </div>
  `,
})
class Places {
  readonly exists = signal(true);
  readonly open = signal(false);
}

describe('[bsTooltip] in', () => {
  const start = async (id: string, setup: (host: Places) => void = () => {}) => {
    const page = await Page.open(Places, setup);
    const corners = () => {
      const { borderStartEndRadius, borderEndEndRadius } = getComputedStyle(el(id));
      return [borderStartEndRadius, borderEndEndRadius];
    };
    const before = corners();
    el(id).focus();
    await page.settle();
    expect(tip()).not.toBeNull();
    expect(corners()).toEqual(before);
    return page;
  };

  it('a button group leaves the corners alone', async () => {
    await start('#grouped');
    expect(tip()!.previousElementSibling).toBe(el('#toolbar'));
  });

  it('an input group leaves the corners alone', async () => {
    await start('#in-input');
    expect(tip()!.previousElementSibling).toBe(el('#input-group'));
  });

  it('a drawing stands outside of it', async () => {
    const page = await Page.open(Places);
    (document.querySelector('#dot') as SVGElement).focus();
    await page.settle();
    expect(tip()!.offsetWidth).toBeGreaterThan(20);
    expect(tip()!.getAttribute('data-bs-placement')).toMatch(/top|bottom/);
  });

  it('a popup stays inside it', async () => {
    await start('#in-popup', () => {});
    expect(el('#popup').contains(tip())).toBe(true);
  });

  it.each(['open', 'closing'])('a group that is removed goes too, when %s', async (state) => {
    const page = await Page.open(Places);
    // Not with focus, which is lost and closes it when the button goes.
    mouse(el('#grouped'), 'mouseenter');
    await page.settle();
    if (state === 'closing') {
      await vi.waitFor(() => expect(Number(getComputedStyle(tip()!).opacity)).toBeGreaterThan(0.9));
      // So that it is still fading below, however busy the machine is.
      tip()!.style.transitionDuration = '20s';
      await page.press('{Escape}');
    }
    expect(document.querySelector('.tooltip')).not.toBeNull();
    page.host.exists.set(false);
    await page.settle();
    expect(document.querySelector('.tooltip')).toBeNull();
  });

  it('an effect that opens it can still be closed', async () => {
    @Component({
      imports: [BsTooltip],
      template: `<button bsTooltip="Wrong" triggers="manual">Save</button>`,
    })
    class Failing {
      readonly hasError = signal(true);
      private readonly tip = viewChild.required(BsTooltip);
      constructor() {
        effect(() => {
          if (this.hasError()) this.tip().open();
        });
      }
    }
    const page = await Page.open(Failing);
    expect(tip()).not.toBeNull();
    await page.press('{Escape}');
    expect(tip()).toBeNull();
  });

  it('a dialog stays inside it, and closes first', async () => {
    const page = await start('#in-dialog', (host) => host.open.set(true));
    expect(el('dialog').contains(tip())).toBe(true);
    await page.press('{Escape}');
    expect(tip()).toBeNull();
    expect(page.host.open()).toBe(true);
    await page.press('{Escape}');
    expect(page.host.open()).toBe(false);
  });
});
