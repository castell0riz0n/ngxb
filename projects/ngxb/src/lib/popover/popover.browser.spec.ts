import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsPlacement, BsTriggers, provideBsConfig } from '@whiteink/ngxb';
import { BsDialog } from '@whiteink/ngxb/dialog';
import { page as browser, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, expectVisibleArrow, Page, styledClasses } from '../../../testing/dom';
import { BsPopover } from './public-api';

@Component({
  imports: [BsPopover, BsDialog],
  template: `
    <h1>Trips</h1>
    <div style="margin: 200px 350px">
      <button
        id="host"
        class="btn-outline"
        tabindex="0"
        #pop="bsPopover"
        [bsPopover]="text() ?? rich"
        [popoverTitle]="richTitle() ? titleTemplate : title()"
        [placement]="placement()"
        [triggers]="triggers()"
        [autoClose]="autoClose()"
        [disablePopover]="disabled()"
        popoverClass="custom"
        (shown)="log.push('shown')"
        (hidden)="log.push('hidden')"
      >
        Details
      </button>
    </div>
    <ng-template #rich
      ><button id="inside" class="btn-outline" tabindex="0" (click)="pop.close()">
        Close
      </button></ng-template
    >
    <ng-template #titleTemplate><em id="em">Seats</em></ng-template>
    <button id="other" class="btn-outline" tabindex="0" bsPopover="Another">Other</button>
    <dialog bsDialog aria-label="Dialog" [(open)]="dialog">
      <button id="in-dialog" class="btn-outline" tabindex="0" bsPopover="Inside">Inside</button>
    </dialog>
  `,
})
class Host {
  readonly text = signal<string | undefined>('Two of eight are free');
  readonly title = signal<string | undefined>('Seats');
  readonly richTitle = signal(false);
  readonly placement = signal<BsPlacement | undefined>(undefined);
  readonly triggers = signal<BsTriggers | undefined>(undefined);
  readonly autoClose = signal<boolean | undefined>(undefined);
  readonly disabled = signal(false);
  readonly dialog = signal(false);
  readonly log: string[] = [];
}

const { innerWidth: width, innerHeight: height } = window;
const tip = () => document.querySelector<HTMLElement>('.popover.show');
const texts = () =>
  [...document.querySelectorAll('.popover.show .popover-body')].map((body) =>
    body.textContent?.trim(),
  );

describe('[bsPopover]', () => {
  beforeEach(async () => {
    await browser.viewport(1000, 700);
  });
  afterEach(() => {
    document.documentElement.dir = '';
    document.documentElement.removeAttribute('data-bs-theme');
  });
  afterAll(() => browser.viewport(width, height));

  const start = async (setup: (host: Host) => void = () => {}) => {
    const page = await Page.open(Host, setup);
    await page.click('#host');
    return page;
  };

  it('opens and closes with a click', async () => {
    const page = await Page.open(Host);
    const host = el('#host');
    expect(host.getAttribute('aria-expanded')).toBe('false');
    expect(host.hasAttribute('aria-controls')).toBe(false);

    await page.click(host);
    expect(tip()!.querySelector('.popover-header')!.textContent?.trim()).toBe('Seats');
    expect(texts()).toEqual(['Two of eight are free']);
    expect(tip()!.classList.contains('custom')).toBe(true);
    expect(host.getAttribute('aria-expanded')).toBe('true');
    expect(host.getAttribute('aria-controls')).toBe(tip()!.id);
    expect(document.activeElement).not.toBe(tip());
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));

    await page.click(host);
    expect(tip()).toBeNull();
    expect(host.getAttribute('aria-expanded')).toBe('false');
    expect(host.hasAttribute('aria-controls')).toBe(false);
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown', 'hidden']));
    expect(document.querySelector('.popover')).toBeNull();
  });

  it('is a dialog with the name of its title', async () => {
    await start();
    const header = tip()!.querySelector('.popover-header')!;
    expect(tip()!.getAttribute('role')).toBe('dialog');
    expect(header.id).not.toBe('');
    expect(tip()!.getAttribute('aria-labelledby')).toBe(header.id);
    expect(el('#host').hasAttribute('aria-describedby')).toBe(false);
  });

  it('follows a title that comes and goes while it is open', async () => {
    const page = await start();
    page.host.title.set(undefined);
    await page.settle();
    expect(tip()!.hasAttribute('role')).toBe(false);
    expect(tip()!.hasAttribute('aria-labelledby')).toBe(false);
    expect(el('#host').getAttribute('aria-describedby')).toBe(tip()!.id);
    page.host.title.set('Places');
    await page.settle();
    expect(tip()!.getAttribute('role')).toBe('dialog');
    expect(el(`#${tip()!.getAttribute('aria-labelledby')}`).textContent!.trim()).toBe('Places');
    expect(el('#host').hasAttribute('aria-describedby')).toBe(false);
  });

  it('describes its element when there is no title', async () => {
    const page = await start((host) => host.title.set(undefined));
    expect(tip()!.hasAttribute('role')).toBe(false);
    expect(el('#host').getAttribute('aria-describedby')).toBe(tip()!.id);
    expect(tip()!.querySelector('.popover-header')).toBeNull();
    await page.click('#host');
    expect(el('#host').hasAttribute('aria-describedby')).toBe(false);
  });

  it('is a tooltip to screen readers when it opens by itself', async () => {
    const page = await Page.open(Host, (host) => host.triggers.set('hover focus'));
    expect(el('#host').hasAttribute('aria-expanded')).toBe(false);
    el('#host').focus();
    await page.settle();
    expect(tip()!.getAttribute('role')).toBe('tooltip');
    expect(el('#host').getAttribute('aria-describedby')).toBe(tip()!.id);
    expect(el('#host').hasAttribute('aria-controls')).toBe(false);
  });

  it('closes with a press outside, but not inside', async () => {
    const page = await start((host) => host.text.set(undefined));
    await page.click(tip()!.querySelector<HTMLElement>('.popover-header')!);
    expect(tip()).not.toBeNull();
    await page.click('#other');
    expect(texts()).toEqual(['Another']);
  });

  it('stays through a press outside when told to', async () => {
    const page = await start((host) => host.autoClose.set(false));
    await page.click('#other');
    expect(texts()).toEqual(['Two of eight are free', 'Another']);
    await page.press('{Escape}');
    expect(texts()).toEqual(['Two of eight are free']);
    await page.press('{Escape}');
    expect(texts()).toEqual([]);
  });

  it('leaves opening and closing to the code when it is manual', async () => {
    const page = await Page.open(Host, (host) => host.triggers.set('manual'));
    const popover = page.fixture.debugElement
      .query((node) => node.nativeElement.id === 'host')
      .injector.get(BsPopover);
    popover.open();
    await page.click('#other');
    expect(texts()).toEqual(['Two of eight are free', 'Another']);
  });

  it('can be reached with Tab, and gives focus back', async () => {
    const page = await start((host) => {
      host.text.set(undefined);
      host.richTitle.set(true);
    });
    expect(tip()!.querySelector('.popover-header #em')).not.toBeNull();
    el('#host').focus();
    await page.press('{Tab}');
    expect(document.activeElement).toBe(el('#inside'));
    await page.press('{Enter}');
    expect(tip()).toBeNull();
    expect(document.activeElement).toBe(el('#host'));
  });

  it('closes before the dialog around it', async () => {
    const page = await Page.open(Host, (host) => host.dialog.set(true));
    await page.click('#in-dialog');
    expect(texts()).toEqual(['Inside']);
    await page.press('{Escape}');
    expect(texts()).toEqual([]);
    expect(page.host.dialog()).toBe(true);
  });

  it('shows with only a title, never with nothing, nor while it is disabled', async () => {
    const page = await start((host) => host.text.set(''));
    expect(tip()).not.toBeNull();
    page.host.title.set('');
    await page.settle();
    expect(tip()).toBeNull();
    await page.click('#host');
    expect(tip()).toBeNull();
    page.host.title.set('Seats');
    page.host.disabled.set(true);
    await page.click('#host');
    expect(tip()).toBeNull();
  });

  it.each<[BsPlacement | undefined, 'ltr' | 'rtl', string]>([
    [undefined, 'ltr', 'right'],
    [undefined, 'rtl', 'left'],
    ['top', 'ltr', 'top'],
    ['bottom', 'ltr', 'bottom'],
  ])('at %s in %s points at its element', async (placement, dir, physical) => {
    document.documentElement.dir = dir;
    await start((host) => host.placement.set(placement));
    expect(tip()!.getAttribute('data-bs-placement')).toBe(physical);
    const box = tip()!.getBoundingClientRect();
    const host = el('#host').getBoundingClientRect();
    const arrow = tip()!.querySelector('.popover-arrow')!.getBoundingClientRect();
    const gap = {
      top: host.top - box.bottom,
      bottom: box.top - host.bottom,
      left: host.left - box.right,
      right: box.left - host.right,
    }[physical];
    expect(gap).toBeCloseTo(8, 0);
    expectVisibleArrow(tip()!.querySelector('.popover-arrow')!, physical);
    const isBeside = physical === 'left' || physical === 'right';
    const middle = ({ x, y, width, height }: DOMRect) =>
      isBeside ? y + height / 2 : x + width / 2;
    expect(middle(arrow)).toBeCloseTo(middle(host), 0);
    const tipOfArrow = {
      top: arrow.bottom - host.top,
      bottom: arrow.top - host.bottom,
      left: arrow.right - host.left,
      right: arrow.left - host.right,
    }[physical];
    expect(tipOfArrow).toBeCloseTo(0, 0);
  });

  it('looks as Bootstrap wants, without the style of a browser popover', async () => {
    await start((host) => host.text.set('A longer text that needs more than one line. '.repeat(3)));
    const style = getComputedStyle(tip()!);
    expect(style.paddingTop).toBe('0px');
    expect(style.marginTop).toBe('0px');
    expect(style.overflow).toBe('visible');
    expect(style.borderTopWidth).toBe('1px');
    expect(tip()!.offsetWidth).toBe(280);
  });

  it('takes its defaults from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({ popover: { placement: 'top', autoClose: false, animation: false } }),
      ],
    });
    const page = await start();
    expect(tip()!.getAttribute('data-bs-placement')).toBe('top');
    expect(tip()!.classList.contains('popover-instant')).toBe(true);
    await page.click('#other');
    expect(texts()).toHaveLength(2);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    const page = await start();
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    await expectAccessible();
  });

  it('only uses classes that Bootstrap has', () => {
    expect(styledClasses(/^(bs-)?popover/)).toEqual([
      'bs-popover-auto',
      'bs-popover-bottom',
      'bs-popover-end',
      'bs-popover-start',
      'bs-popover-top',
      'popover',
      'popover-arrow',
      'popover-body',
      'popover-header',
      'popover-instant',
    ]);
  });
});
