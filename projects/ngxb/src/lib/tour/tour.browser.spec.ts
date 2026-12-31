import { Component, effect, inject, Injector, signal, TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { BsDialog } from '@whiteink/ngxb/dialog';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsTourAnchor, BsTourOptions, BsTourRef, BsTourService, BsTourStep } from './public-api';

@Component({
  imports: [BsDialog, BsMenu, BsMenuToggle, BsTourAnchor],
  template: `
    <main>
      <h1>Harbour</h1>
      <button type="button" class="start" (click)="start()">Start</button>
      <button type="button" class="btn-solid theme-primary toggle" [bsMenuToggle]="menu">
        Help
      </button>
      <div bsMenu #menu="bsMenu">
        <button type="button" class="menu-item" (click)="start()">Tour</button>
      </div>
      <div [style.height.px]="above()"></div>
      @if (hasOne()) {
        <button type="button" class="btn-outline theme-primary one" bsTourAnchor="one">One</button>
      }
      @if (hasTwo()) {
        <button type="button" class="btn-outline theme-primary two" bsTourAnchor="two">Two</button>
      }
      <div style="height: 2000px"></div>
      <button type="button" class="btn-outline theme-primary three" bsTourAnchor="three">
        Three
      </button>
      <dialog bsDialog aria-label="Ship" [(open)]="isOpen">
        <p bsTourAnchor="ship">A ship</p>
        <button type="button" class="yes">Yes</button>
        <button type="button" class="no">No</button>
      </dialog>
      <ng-template #text>See <a href="#more">more</a></ng-template>
    </main>
  `,
})
class Host {
  private readonly tour = inject(BsTourService);
  readonly text = viewChild.required<TemplateRef<unknown>>('text');
  readonly above = signal(0);
  readonly hasOne = signal(true);
  readonly hasTwo = signal(true);
  readonly isOpen = signal(false);
  steps: BsTourStep[] = ['one', 'two', 'three'].map((target) => ({
    target,
    title: `About ${target}`,
    text: `This is ${target}.`,
  }));
  options: BsTourOptions = {};
  ref: BsTourRef | null = null;

  start() {
    this.ref = this.tour.start(this.steps, this.options);
  }
}

const panel = () => document.querySelector<HTMLElement>('.popover[role=dialog]');
const title = () => panel()?.querySelector('.popover-header')?.textContent;
const button = (name: string) =>
  [...panel()!.querySelectorAll('button')].find((one) => one.textContent!.trim() === name)!;

async function open(setup: (host: Host) => void = () => {}): Promise<Page<Host>> {
  const page = await Page.open(Host, setup);
  // Safari does not focus a button that is clicked, so focus could not go back there.
  el('.start').focus();
  await page.press('{Enter}');
  return page;
}
const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));
const expectStep = (name: string) => expect.poll(title, { timeout: 5000 }).toBe(`About ${name}`);

describe('BsTourService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => (document.documentElement.dir = ''));

  for (const direction of ['ltr', 'rtl']) {
    it(`goes from one step to the next, ${direction}`, async () => {
      document.documentElement.dir = direction;
      const page = await open();
      await expectStep('one');
      expect(panel()!.matches(':popover-open')).toBe(true);
      expect(document.activeElement).toBe(button('Next'));
      expect(button('Back')).toBeUndefined();
      expect(panel()!.textContent).toContain('1 of 3');
      const spot = document.querySelector('.bs-tour-shade > div')!.getBoundingClientRect();
      const target = el('.one').getBoundingClientRect();
      expect(spot.x).toBeCloseTo(target.x - 4, 0);
      expect(spot.width).toBeCloseTo(target.width + 8, 0);
      expect(panel()!.getBoundingClientRect().top).toBeGreaterThanOrEqual(target.bottom);
      await expectAccessible();

      await page.press('{Enter}');
      await expectStep('two');
      expect(document.activeElement).toBe(button('Next'));
      await page.click(button('Next'));
      await expectStep('three');
      expect(el('.three').getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight);
      expect(button('Skip')).toBeUndefined();
      await page.click(button('Back'));
      await expectStep('two');
      expect(page.host.ref!.step()).toBe(1);
      page.host.ref!.next();
      await expectStep('three');
      await page.click(button('Done'));
      expect(await page.host.ref!.closed).toEqual({ completed: true, step: 2 });
      expect(panel()).toBeNull();
      expect(document.querySelector('.bs-tour-shade')).toBeNull();
      expect(document.activeElement).toBe(el('.start'));
    });
  }

  it('keeps the page from being used', async () => {
    const page = await open((host) => (host.steps[0].text = host.text()));
    await expectStep('one');
    const { x, y } = el('.toggle').getBoundingClientRect();
    expect(document.elementFromPoint(x + 5, y + 5)!.closest('.bs-tour-shade')).not.toBeNull();
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      await page.press('{Tab}');
      seen.push(document.activeElement!.textContent!.trim());
    }
    expect(seen).toEqual(['more', 'Skip', 'Next', 'more']);
    await page.press('{Shift>}{Tab}{/Shift}');
    expect(document.activeElement).toBe(button('Next'));
  });

  it('ends with Escape, and remembers that', async () => {
    const page = await open((host) => (host.options = { id: 'first', once: true }));
    const tour = TestBed.inject(BsTourService);
    await expectStep('one');
    expect(tour.hasSeen('first')).toBe(false);
    await page.press('{Escape}');
    expect(await page.host.ref!.closed).toEqual({ completed: false, step: 0 });
    expect(tour.hasSeen('first')).toBe(true);
    await page.click('.start');
    expect(page.host.ref).toBeNull();
    tour.forget('first');
    await page.click('.start');
    await expectStep('one');
  });

  it('waits for a target, and leaves out one that does not come', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const page = await open((host) => {
      host.hasTwo.set(false);
      host.steps[1].before = () => setTimeout(() => host.hasTwo.set(true), 300);
    });
    await expectStep('one');
    await page.click(button('Next'));
    await expectStep('two');
    expect(warn).not.toHaveBeenCalled();

    page.host.steps[1].before = undefined;
    page.host.hasTwo.set(false);
    // It went away under the panel.
    await expectStep('three');
    expect(warn).toHaveBeenCalledOnce();
    page.host.ref!.back();
    await expectStep('one');
  });

  it('goes on when the way to the next step takes the target away', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const before = vi.fn();
    const page = await open((host) => {
      host.hasTwo.set(false);
      host.steps[0].before = vi.fn();
      host.steps[1].before = before.mockImplementation(async () => {
        host.hasOne.set(false);
        await wait(200);
        setTimeout(() => host.hasTwo.set(true), 200);
      });
    });
    await expectStep('one');
    page.host.ref!.next();
    page.host.ref!.next();
    await expectStep('two');
    expect(document.activeElement).toBe(button('Next'));
    expect(before).toHaveBeenCalledOnce();
    expect(page.host.steps[0].before).toHaveBeenCalledOnce();
    expect(warn).not.toHaveBeenCalled();
  });

  it('can start in an effect', async () => {
    const page = await Page.open(Host);
    const isLoaded = signal(false);
    const refs: (BsTourRef | null)[] = [];
    effect(
      () => {
        if (isLoaded()) refs.push(TestBed.inject(BsTourService).start(page.host.steps));
      },
      { injector: TestBed.inject(Injector) },
    );
    isLoaded.set(true);
    await expectStep('one');
    await page.click(button('Next'));
    await expectStep('two');
    expect(refs).toHaveLength(1);
  });

  it('lies over a target that leaves no room', async () => {
    await open((host) => (host.steps[0].target = () => el('main')));
    await expectStep('one');
    const { top, bottom } = panel()!.getBoundingClientRect();
    expect(top).toBeGreaterThanOrEqual(0);
    expect(bottom).toBeLessThanOrEqual(innerHeight);
    expect(panel()!.scrollHeight).toBeLessThanOrEqual(panel()!.clientHeight);
    expect(button('Next').getBoundingClientRect().height).toBeGreaterThan(10);
  });

  it('follows a target that moves', async () => {
    const page = await open();
    await expectStep('one');
    const before = el('.one').getBoundingClientRect().top;
    page.host.above.set(90);
    const spot = () => document.querySelector('.bs-tour-shade > div')!.getBoundingClientRect();
    await expect.poll(() => spot().top).toBeCloseTo(before + 90 - 4, 0);
    const { bottom } = el('.one').getBoundingClientRect();
    expect(panel()!.getBoundingClientRect().top).toBeGreaterThanOrEqual(bottom);
  });

  it('waits for what a target looks in, and leaves Tab alone meanwhile', async () => {
    const page = await open((host) => {
      host.hasTwo.set(false);
      host.steps = [
        {
          ...host.steps[1],
          target: () => document.querySelector('.two')!.firstChild!.parentElement,
        },
      ];
    });
    el('.start').focus();
    await page.press('{Tab}');
    expect(document.activeElement).toBe(el('.toggle'));
    page.host.hasTwo.set(true);
    await expectStep('two');
  });

  it('can be left while it waits', async () => {
    const page = await open((host) => (host.steps = [{ ...host.steps[0], target: 'nowhere' }]));
    await page.press('{Escape}');
    expect(await page.host.ref!.closed).toEqual({ completed: false, step: -1 });
  });

  it('lies above a modal dialog, and can be used there', async () => {
    const page = await open((host) => {
      const ship = { target: 'ship', title: 'About ship', text: 'It floats.' };
      host.steps[1] = { ...ship, before: () => host.isOpen.set(true) };
      host.steps[2].before = () => host.isOpen.set(false);
    });
    await expectStep('one');
    await page.click(button('Next'));
    await expectStep('ship');
    expect(panel()!.closest('dialog')).not.toBeNull();
    await page.click(button('Next'));
    await expectStep('three');
    await page.press('{Escape}');
    expect(panel()).toBeNull();
  });

  it('goes on after a dialog that closes slowly', async () => {
    const page = await open((host) => {
      const ship = { target: 'ship', title: 'About ship', text: 'It floats.' };
      host.steps[0] = { ...ship, before: () => host.isOpen.set(true) };
      host.steps[2].before = async () => {
        host.isOpen.set(false);
        await wait(100);
      };
      host.steps.splice(1, 1);
    });
    await expectStep('ship');
    await page.click(button('Next'));
    await expectStep('three');
    expect(document.querySelector('dialog')!.open).toBe(false);
    expect(document.activeElement).toBe(button('Done'));
    await page.click(button('Done'));
    expect(await page.host.ref!.closed).toEqual({ completed: true, step: 1 });
  });

  it('leaves the keyboard to a dialog that opens above it, and goes on after that', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const page = await open((host) => (host.steps[1].before = () => host.isOpen.set(true)));
    await expectStep('one');
    page.host.isOpen.set(true);
    await expect.poll(() => el<HTMLDialogElement>('dialog').matches(':modal')).toBe(true);
    await page.click('.yes');
    await page.press('{Tab}');
    expect(document.activeElement).toBe(el('.no'));
    // The panel lies below, and so does its button.
    page.host.ref!.next();
    await wait(3300);
    expect(warn).not.toHaveBeenCalled();
    expect(page.host.ref!.step()).toBe(0);
    page.host.isOpen.set(false);
    await expectStep('two');
    expect(document.activeElement).toBe(button('Next'));
  });

  it('gives focus back to the button of a menu that started it', async () => {
    const page = await Page.open(Host);
    await page.click('.toggle');
    await page.click('.menu-item');
    await expectStep('one');
    await page.press('{Escape}');
    expect(document.activeElement).toBe(el('.toggle'));
  });

  it('only runs one at a time, and ends with the app', async () => {
    const page = await open();
    await expectStep('one');
    const first = page.host.ref!;
    page.host.start();
    expect((await first.closed).completed).toBe(false);
    await expectStep('one');
    expect(document.querySelectorAll('.bs-tour-shade')).toHaveLength(1);
    TestBed.resetTestingModule();
    expect(panel()).toBeNull();
    expect(document.querySelector('.bs-tour-shade')).toBeNull();
  });

  it('takes its texts from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ tour: { labels: { next: 'On' } } })],
    });
    await open();
    await expectStep('one');
    expect(button('On')).toBeDefined();
  });
});
