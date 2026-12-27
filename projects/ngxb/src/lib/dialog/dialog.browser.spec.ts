import { Component, effect, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsPopover } from '../popover/public-api';
import { BsInputDatepicker } from '../datepicker/public-api';
import { BsDialog, BsDialogClose, BsDialogDismiss } from './public-api';

@Component({
  imports: [BsDialog, BsDialogClose, BsDialogDismiss, BsInputDatepicker, FormsModule],
  template: `
    <button id="opener" tabindex="0" (click)="open.set(true)">Open</button>
    <div style="height: 3000px"></div>
    @if (shown()) {
      <dialog
        id="dialog"
        class="mine"
        aria-labelledby="title"
        bsDialog
        #dialog="bsDialog"
        [(open)]="open"
        [size]="size()"
        [fullscreen]="fullscreen()"
        [scrollable]="scrollable()"
        [backdrop]="backdrop()"
        [keyboard]="keyboard()"
        [modal]="modal()"
        [animation]="animation()"
        [beforeDismiss]="beforeDismiss()"
        (shown)="log.push('shown')"
        (hidden)="log.push('hidden')"
        (closed)="log.push('closed ' + $event)"
        (dismissed)="log.push('dismissed ' + $event)"
      >
        <div class="dialog-header">
          <h2 class="dialog-title" id="title">Edit trip</h2>
          <button id="x" class="btn-close" aria-label="Close" [bsDialogDismiss]="'x'"></button>
        </div>
        <div class="dialog-body">
          <input
            id="date"
            aria-label="Date"
            bsDatepicker
            [showOnFocus]="false"
            #date="bsDatepicker"
          />
          <label id="file-label" for="date">Date</label>
          <button id="pick" class="btn-outline" tabindex="0" (click)="date.open()">Pick</button>
          <input type="file" id="file" aria-label="File" />
          <button id="inner" class="btn-outline" tabindex="0" (click)="nested.set(true)">
            Another
          </button>
          <form method="dialog"><button id="native" class="btn-outline">Native</button></form>
        </div>
        <div class="dialog-footer">
          <button id="save" class="btn-solid theme-primary" [bsDialogClose]="'saved'">Save</button>
        </div>
      </dialog>
      <dialog id="nested" aria-label="Another" bsDialog [(open)]="nested">
        <div class="dialog-body"><button id="nested-button">OK</button></div>
      </dialog>
    }
  `,
})
class Host {
  readonly shown = signal(true);
  readonly open = signal(false);
  readonly nested = signal(false);
  readonly size = signal<'sm' | 'lg' | 'xl' | '2xl' | undefined>(undefined);
  readonly fullscreen = signal<boolean | 'sm' | 'md' | 'lg' | 'xl' | '2xl'>(false);
  readonly scrollable = signal<boolean | undefined>(undefined);
  readonly backdrop = signal<boolean | 'static' | undefined>(undefined);
  readonly keyboard = signal<boolean | undefined>(undefined);
  readonly modal = signal(true);
  readonly animation = signal<boolean | undefined>(undefined);
  readonly beforeDismiss = signal<((reason: unknown) => boolean | Promise<boolean>) | undefined>(
    undefined,
  );
  readonly log: string[] = [];
}

const dialog = () => el<HTMLDialogElement>('#dialog');
const nested = () => el<HTMLDialogElement>('#nested');
const isLocked = () => getComputedStyle(document.documentElement).overflowY === 'hidden';
const closed = () => vi.waitFor(() => expect(dialog().open).toBe(false));
/** Long enough for a dialog to have closed, had it been going to. */
const wait = () => new Promise((resolve) => setTimeout(resolve, 400));

describe('dialog[bsDialog]', () => {
  const start = async (setup: (host: Host) => void = () => {}) => {
    const page = await Page.open(Host, setup);
    await page.click('#opener');
    return page;
  };
  const shown = (page: Page<Host>) => vi.waitFor(() => expect(page.host.log).toContain('shown'));

  it('opens above the page, with focus inside and the page locked', async () => {
    const page = await start();
    expect(dialog().matches(':modal')).toBe(true);
    expect(dialog().contains(document.activeElement)).toBe(true);
    expect(isLocked()).toBe(true);
    await shown(page);
    expect(getComputedStyle(dialog()).opacity).toBe('1');
    expect([...dialog().classList].sort()).toEqual(['dialog', 'mine']);
  });

  it('lets a press focus what is inside', async () => {
    const page = await start();
    await page.click('#file-label');
    expect(document.activeElement).toBe(el('#date'));
    await page.click('#inner');
    expect(nested().open).toBe(true);
    page.host.nested.set(false);
    await page.settle();
    await vi.waitFor(() => expect(document.activeElement).toBe(el('#inner')));
  });

  it('keeps Tab inside', async () => {
    const page = await start();
    const outside: Element[] = [];
    for (let i = 0; i < 12; i++) {
      await page.press(i < 6 ? '{Tab}' : '{Shift>}{Tab}{/Shift}');
      const active = document.activeElement!;
      // Between the last and the first control, focus visits the browser itself.
      if (active !== document.body && !dialog().contains(active)) outside.push(active);
    }
    expect(outside).toEqual([]);
  });

  it('closes on Escape, returns focus and unlocks the page', async () => {
    const page = await start();
    await shown(page);
    page.fixture.nativeElement.ownerDocument.defaultView.scrollTo(0, 0);
    await page.press('{Escape}');
    expect(page.host.open()).toBe(false);
    await closed();
    expect(page.host.log).toEqual(['shown', 'dismissed escape', 'hidden']);
    expect(document.activeElement).toBe(el('#opener'));
    expect(isLocked()).toBe(false);
    expect([...dialog().classList].sort()).toEqual(['dialog', 'mine']);
  });

  it('gives the value of the button that closes it, or the reason', async () => {
    const page = await start();
    await page.click('#save');
    await closed();
    await page.click('#opener');
    await page.click('#x');
    await closed();
    expect(page.host.log.filter((entry) => entry.includes(' '))).toEqual([
      'closed saved',
      'dismissed x',
    ]);
  });

  it('takes one answer, however often a button is pressed while it fades', async () => {
    const page = await start();
    el('#save').click();
    el('#save').click();
    el('#x').click();
    await closed();
    await page.settle();
    expect(page.host.log.filter((entry) => entry.includes(' '))).toEqual(['closed saved']);
  });

  it('closes on a press outside, but not when the press began inside', async () => {
    const page = await start();
    const { left, top } = dialog().getBoundingClientRect();
    const send = (type: string, x: number, y: number) =>
      dialog().dispatchEvent(
        new PointerEvent(type, { bubbles: true, detail: 1, clientX: x, clientY: y }),
      );
    send('pointerdown', left + 5, top + 5);
    send('click', 5, 5);
    await wait();
    expect(dialog().open).toBe(true);
    await page.clickAt(5, 5);
    await closed();
    expect(page.host.log).toContain('dismissed backdrop');
  });

  it.each<[string, Partial<Record<'backdrop' | 'keyboard', false | 'static'>>]>([
    ['a static backdrop', { backdrop: 'static' }],
    ['no backdrop', { backdrop: false }],
  ])('stays open on a press outside with %s', async (_, { backdrop }) => {
    const page = await start((h) => h.backdrop.set(backdrop));
    await shown(page);
    let bounced = false;
    const observer = new MutationObserver(() => {
      bounced ||= dialog().classList.contains('dialog-static');
    });
    observer.observe(dialog(), { attributeFilter: ['class'] });
    await page.clickAt(5, 5);
    observer.disconnect();
    expect(bounced).toBe(backdrop === 'static');
    await vi.waitFor(() => expect(dialog().classList.contains('dialog-static')).toBe(false));
    await wait();
    expect(dialog().open).toBe(true);
    expect(dialog().classList.contains('dialog-no-backdrop')).toBe(backdrop === false);
  });

  it('ignores Escape, however often, with keyboard off', async () => {
    const page = await start((h) => h.keyboard.set(false));
    await page.press('{Escape}');
    await page.press('{Escape}');
    await page.press('{Escape}');
    await wait();
    expect(dialog().open).toBe(true);
    await page.click('#x');
    await closed();
  });

  it.each([false, true])('may refuse to be dismissed (later: %s)', async (later) => {
    const reasons: unknown[] = [];
    let answer = false;
    const page = await start((h) =>
      h.beforeDismiss.set((reason) => {
        reasons.push(reason);
        return later ? Promise.resolve(answer) : answer;
      }),
    );
    await page.press('{Escape}');
    await page.press('{Escape}');
    await page.clickAt(5, 5);
    await page.click('#x');
    await wait();
    expect(dialog().open).toBe(true);
    expect(page.host.open()).toBe(true);
    expect(reasons).toEqual(['escape', 'escape', 'backdrop', 'x']);
    answer = true;
    await page.press('{Escape}');
    await closed();
  });

  it('asks once while it waits for the answer', async () => {
    let agree = (_: boolean) => {};
    const ask = vi.fn(() => new Promise<boolean>((resolve) => (agree = resolve)));
    const page = await start((h) => h.beforeDismiss.set(ask));
    await page.press('{Escape}');
    await page.press('{Escape}');
    expect(ask).toHaveBeenCalledTimes(1);
    expect(dialog().open).toBe(true);
    agree(true);
    await closed();
  });

  it('answers the close request of the browser itself, such as a back gesture', async () => {
    let answer = false;
    const page = await start((h) => h.beforeDismiss.set(() => answer));
    const request = () => dialog().dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(request()).toBe(false);
    expect(page.host.open()).toBe(true);
    answer = true;
    request();
    await closed();
    expect(page.host.log).toContain('dismissed escape');
  });

  it('asks no permission to close with a value', async () => {
    const page = await start((h) => h.beforeDismiss.set(() => false));
    await page.click('#save');
    await closed();
    expect(page.host.log).toContain('closed saved');
  });

  it('follows open in both directions, and may start open', async () => {
    const page = await Page.open(Host, (h) => h.open.set(true));
    expect(dialog().matches(':modal')).toBe(true);
    page.host.open.set(false);
    await page.settle();
    await closed();
    await page.settle();
    expect(page.host.log.at(-1)).toBe('hidden');
    expect(page.host.log.some((entry) => entry.includes(' '))).toBe(false);
  });

  it('may be opened again while it closes', async () => {
    const page = await start();
    await shown(page);
    page.host.open.set(false);
    await page.settle();
    page.host.open.set(true);
    await page.settle();
    await wait();
    expect(dialog().matches(':modal')).toBe(true);
    expect(dialog().classList.contains('hiding')).toBe(false);
    expect(dialog().inert).toBe(false);
    expect(isLocked()).toBe(true);
  });

  /** So that a busy browser is not done before the test has looked. */
  const fadeSlowly = () => (dialog().style.transitionDuration = '10s');

  it('has the focus again when it is opened again while it closes', async () => {
    const page = await start();
    await shown(page);
    el('#pick').focus();
    fadeSlowly();
    page.host.open.set(false);
    await page.settle();
    // The browser takes the focus away only when it draws.
    await vi.waitFor(() => expect(document.activeElement).toBe(document.body));
    page.host.open.set(true);
    await page.settle();
    expect(document.activeElement).toBe(el('#pick'));
  });

  it('has the focus again when it is opened again as it has just faded out', async () => {
    const page = await start();
    await shown(page);
    el('#pick').focus();
    fadeSlowly();
    page.host.open.set(false);
    await page.settle();
    await vi.waitFor(() => expect(document.activeElement).toBe(document.body));
    // All in one go, before the dialog can tell that the fade is over.
    for (const animation of dialog().getAnimations()) animation.finish();
    page.host.open.set(true);
    TestBed.tick();
    expect(dialog().open).toBe(true);
    expect(document.activeElement).toBe(el('#pick'));
  });

  it('asks anew after it was closed and opened while a question was open', async () => {
    const answers: ((answer: boolean) => void)[] = [];
    const ask = vi.fn(() => new Promise<boolean>((resolve) => answers.push(resolve)));
    const page = await start((h) => h.beforeDismiss.set(ask));
    await page.press('{Escape}');
    page.host.open.set(false);
    await page.settle();
    page.host.open.set(true);
    await page.settle();
    await page.press('{Escape}');
    expect(ask).toHaveBeenCalledTimes(2);
    // The answer to the old question changes nothing, not even that one is open.
    answers[0](true);
    await page.settle();
    await page.press('{Escape}');
    expect(ask).toHaveBeenCalledTimes(2);
    expect(dialog().open).toBe(true);
    answers[1](true);
    await closed();
  });

  it('notices when the browser closes it', async () => {
    const page = await start();
    await page.click('#native');
    await closed();
    await vi.waitFor(() => expect(page.host.log).toContain('dismissed undefined'));
    expect(page.host.open()).toBe(false);
    expect(isLocked()).toBe(false);
  });

  it('is not closed by a cancelled file choice', async () => {
    await start();
    el('#file').dispatchEvent(new Event('cancel', { bubbles: true }));
    await wait();
    expect(dialog().open).toBe(true);
  });

  it('leaves nothing behind when removed while open', async () => {
    const page = await start();
    page.host.shown.set(false);
    await page.settle();
    expect(isLocked()).toBe(false);
    expect(document.activeElement).toBe(el('#opener'));
    await page.press('{Escape}');
    expect(page.host.log).not.toContain('dismissed escape');
  });

  it('closes only the topmost of two', async () => {
    const page = await start();
    await page.click('#inner');
    expect(nested().matches(':modal')).toBe(true);
    await page.press('{Escape}');
    await vi.waitFor(() => expect(nested().open).toBe(false));
    expect(dialog().open).toBe(true);
    expect(isLocked()).toBe(true);
    expect(document.activeElement).toBe(el('#inner'));
    await page.press('{Escape}');
    await closed();
    expect(isLocked()).toBe(false);
  });

  it.each([true, false])('leaves Escape to a popup inside it (modal: %s)', async (modal) => {
    const page = await start((h) => h.modal.set(modal));
    await page.click('#pick');
    const popup = () => el('[data-vc="calendar"]:not([data-vc-calendar-closing])');
    expect(popup()).toBeTruthy();
    await page.press('{Escape}');
    expect(popup()).toBeFalsy();
    await wait();
    expect(dialog().open).toBe(true);
    await page.press('{Escape}');
    await closed();
  });

  it('leaves the page usable when it is not modal, and still closes on Escape', async () => {
    const page = await start((h) => h.modal.set(false));
    expect(dialog().open).toBe(true);
    expect(dialog().matches(':modal')).toBe(false);
    expect(dialog().classList.contains('dialog-nonmodal')).toBe(true);
    expect(isLocked()).toBe(false);
    await page.clickAt(5, 700);
    el('#opener').focus();
    await page.press('{Escape}');
    await wait();
    expect(dialog().open).toBe(true);
    el('#x').focus();
    await page.press('{Escape}');
    await closed();
    expect(document.activeElement).toBe(el('#opener'));
  });

  it('does not take focus back from the page when a non-modal one closes', async () => {
    const page = await start((h) => h.modal.set(false));
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    const button = document.createElement('button');
    document.body.append(button);
    button.focus();
    page.host.open.set(false);
    await page.settle();
    await closed();
    expect(document.activeElement).toBe(button);
    button.remove();
  });

  it('takes defaults from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ dialog: { size: 'lg', scrollable: true, keyboard: false } })],
    });
    const page = await start();
    expect([...dialog().classList]).toEqual(
      expect.arrayContaining(['dialog-lg', 'dialog-scrollable']),
    );
    await page.press('{Escape}');
    await wait();
    expect(dialog().open).toBe(true);
    page.host.size.set('sm');
    await page.settle();
    expect(dialog().classList.contains('dialog-lg')).toBe(false);
    expect(dialog().classList.contains('dialog-sm')).toBe(true);
  });

  it('can give every class that Bootstrap styles', async () => {
    const page = await Page.open(Host);
    const seen = new Set<string>();
    const look = () => {
      for (const e of document.querySelectorAll('[class]')) e.classList.forEach((c) => seen.add(c));
    };
    const observer = new MutationObserver(look);
    observer.observe(document, { attributeFilter: ['class'], subtree: true, childList: true });
    const { size, fullscreen, scrollable, animation, modal, backdrop, open } = page.host;
    for (const value of ['sm', 'lg', 'xl', '2xl'] as const) {
      size.set(value);
      fullscreen.set(value);
      await page.settle();
    }
    fullscreen.set(true);
    scrollable.set(true);
    animation.set(false);
    modal.set(false);
    backdrop.set(false);
    open.set(true);
    await page.settle();
    open.set(false);
    await page.settle();
    fullscreen.set('md');
    modal.set(true);
    backdrop.set('static');
    open.set(true);
    await page.settle();
    await page.clickAt(5, 5);
    observer.disconnect();
    // The app adds the first two itself. A swap is the app closing one dialog and opening another.
    const skipped = ['dialog-slide-down', 'dialog-slide-up', 'dialog-swap-in'];
    const wanted = styledClasses(/(^|:)dialog(-|$)/);
    expect(wanted.length).toBeGreaterThan(15);
    expect(wanted.filter((name) => !seen.has(name) && !skipped.includes(name))).toEqual([]);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    await start();
    await expectAccessible();
    document.documentElement.removeAttribute('data-bs-theme');
  });
});

describe('dialog[bsDialog] with others', () => {
  /** Two dialogs in a row, the second written before or after the first. */
  @Component({
    imports: [BsDialog],
    template: `
      <button id="opener" tabindex="0" (click)="first.set(true)">Open</button>
      <dialog id="before" aria-label="Before" bsDialog [(open)]="before"><button>B</button></dialog>
      <dialog id="first" aria-label="First" bsDialog [(open)]="first">
        <button id="to-before" (click)="first.set(false); before.set(true)">Next</button>
        <button id="to-after" (click)="first.set(false); after.set(true)">Next</button>
      </dialog>
      <dialog id="after" aria-label="After" bsDialog [(open)]="after"><button>A</button></dialog>
    `,
  })
  class Steps {
    readonly before = signal(false);
    readonly first = signal(false);
    readonly after = signal(false);
  }

  it.each(['before', 'after'])('gives focus back after a next step, %s it', async (next) => {
    const page = await Page.open(Steps);
    await page.click('#opener');
    await page.click(`#to-${next}`);
    await vi.waitFor(() => expect(el<HTMLDialogElement>('#first').open).toBe(false));
    await page.press('{Escape}');
    await vi.waitFor(() => expect(document.querySelector('dialog[open]')).toBeNull());
    expect(document.activeElement).toBe(el('#opener'));
  });

  it('gives focus back after a next step that comes while the first one fades', async () => {
    const page = await Page.open(Steps);
    await page.click('#opener');
    page.host.first.set(false);
    await page.settle();
    // The browser takes the focus away only when it draws.
    await vi.waitFor(() => expect(document.activeElement).toBe(document.body));
    page.host.after.set(true);
    await page.settle();
    await vi.waitFor(() => expect(el<HTMLDialogElement>('#first').open).toBe(false));
    await page.press('{Escape}');
    await vi.waitFor(() => expect(document.querySelector('dialog[open]')).toBeNull());
    expect(document.activeElement).toBe(el('#opener'));
  });

  it('takes along what was opened in it', async () => {
    @Component({
      imports: [BsDialog, BsPopover],
      template: `<dialog aria-label="Trip" bsDialog [(open)]="open">
        <button id="more" tabindex="0" bsPopover="More about it" [autoClose]="false">More</button>
      </dialog>`,
    })
    class WithPopover {
      readonly open = signal(true);
    }
    const page = await Page.open(WithPopover);
    await page.click('#more');
    expect(document.querySelector('.popover.show')).not.toBeNull();
    page.host.open.set(false);
    await page.settle();
    expect(document.querySelector('.popover.show')).toBeNull();
    await vi.waitFor(() => expect(document.querySelector('dialog[open]')).toBeNull());
    page.host.open.set(true);
    await page.settle();
    await page.click('#more');
    el<HTMLDialogElement>('dialog').close();
    await vi.waitFor(() => expect(page.host.open()).toBe(false));
    await page.settle();
    expect(document.querySelector('.popover.show')).toBeNull();
  });

  it('can be opened, although an effect has dismissed it', async () => {
    @Component({
      imports: [BsDialog],
      template: `<dialog aria-label="Trip" bsDialog [(open)]="open"></dialog>`,
    })
    class Leaving {
      readonly open = signal(false);
      private readonly dialog = viewChild.required(BsDialog);
      constructor() {
        effect(() => void this.dialog().dismiss());
        effect(() => this.dialog().close(1));
      }
    }
    const page = await Page.open(Leaving);
    page.host.open.set(true);
    await page.settle();
    expect(page.host.open()).toBe(true);
  });

  it('leaves the form around it alone when it is dismissed', async () => {
    @Component({
      imports: [BsDialog, BsDialogDismiss],
      template: `<form (submit)="submits = submits + 1; $event.preventDefault()">
        <dialog aria-label="Trip" bsDialog [open]="true">
          <button id="x" bsDialogDismiss>X</button>
        </dialog>
      </form>`,
    })
    class InForm {
      submits = 0;
    }
    const page = await Page.open(InForm);
    await page.click('#x');
    expect(page.host.submits).toBe(0);
  });
});
