import { Component, inject, signal, TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { firstValueFrom, NEVER, of, Subject, throwError } from 'rxjs';
import { cdp, server, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsDialog } from '../dialog/public-api';
import { BsToastService } from '../toast/public-api';
import { BsSpinner, BsSpinnerOptions, BsSpinnerService } from './public-api';

const box = (element: Element) => element.getBoundingClientRect();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const all = () => [...document.querySelectorAll<HTMLElement>('.bs-spinner-overlay')];
const global = () => el<HTMLDialogElement>('dialog.bs-spinner-overlay');
/** It fades out. */
const gone = async (page: Page<unknown>) => {
  await page.settle();
  await vi.waitFor(() => expect(all()).toEqual([]));
};
const status = (element: Element) => element.querySelector('[role=status]')!;

@Component({
  imports: [BsDialog, BsSpinner],
  template: `
    <h1>Trips</h1>
    <button id="save" class="btn-solid theme-primary" (click)="presses = presses + 1">Save</button>
    <div id="named" [bsSpinner]="'prices'" style="padding: 40px; border-radius: 12px">
      Prices <button id="refresh" (click)="presses = presses + 1">Refresh</button>
      <a id="off" href="#x" inert>Off</a>
      @if (isMore()) {
        <button id="more">More</button>
      }
    </div>
    <div
      id="own"
      [bsSpinner]="isLoading()"
      [spinnerOptions]="options()"
      style="position: absolute; top: 300px; width: 300px; height: 150px"
    >
      <button>Inside</button>
    </div>
    <dialog bsDialog aria-label="Trip" [(open)]="isOpen"><button id="in">In</button></dialog>
    <ng-template #plane><b class="plane">Plane</b></ng-template>
  `,
})
class Host {
  readonly spinner = inject(BsSpinnerService);
  readonly isLoading = signal(false);
  readonly isMore = signal(false);
  readonly isOpen = signal(false);
  readonly options = signal<BsSpinnerOptions>({});
  readonly plane = viewChild.required<TemplateRef<unknown>>('plane');
  presses = 0;
}

afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

describe('BsSpinnerService', () => {
  it('covers the page, and lets go of it', async () => {
    const page = await Page.open(Host);
    el('#save').focus();
    page.host.spinner.show();
    await page.settle();
    expect(global().matches(':modal')).toBe(true);
    const { width, height, left, top } = box(global());
    expect([left, top]).toEqual([0, 0]);
    expect(width).toBeCloseTo(document.documentElement.clientWidth, -1);
    expect(height).toBeCloseTo(window.innerHeight, 0);
    expect(status(global()).textContent!.trim()).toBe('Loading…');
    expect(getComputedStyle(document.documentElement).overflowY).toBe('hidden');

    // Neither the mouse nor the keyboard reaches what is under it.
    const { x, y } = box(el('#save'));
    await page.clickAt(x + 5, y + 5);
    await page.press('{Enter}');
    await page.press('{Tab}');
    await page.press('{Enter}');
    expect(page.host.presses).toBe(0);
    await page.press('{Escape}');
    await page.press('{Escape}');
    // As long as it would take to fade.
    await wait(250);
    expect(global().matches(':modal')).toBe(true);

    page.host.spinner.hide();
    await gone(page);
    expect(document.activeElement).toBe(el('#save'));
    expect(document.documentElement.classList).not.toContain('dialog-open');
    await page.press('{Enter}');
    expect(page.host.presses).toBe(1);
  });

  it('stays until everyone who showed it has hidden it', async () => {
    const page = await Page.open(Host);
    const { spinner } = page.host;
    spinner.show();
    spinner.show('global', { text: 'Two' });
    spinner.hide();
    await page.settle();
    expect(status(global()).textContent).toContain('Two');
    expect(spinner.isShown()()).toBe(true);
    spinner.hide();
    await gone(page);
    expect(spinner.isShown()()).toBe(false);

    // Hiding too often does no harm.
    spinner.hide();
    spinner.show();
    await page.settle();
    expect(all()).toHaveLength(1);
    spinner.show();
    spinner.hide('global', { force: true });
    await gone(page);
  });

  it('lies over a dialog, which stays open', async () => {
    const page = await Page.open(Host);
    page.host.isOpen.set(true);
    await page.settle();
    el('#in').focus();
    page.host.spinner.show();
    await page.settle();
    const { x, y, width, height } = box(el('#in'));
    expect(global().contains(document.elementFromPoint(x + width / 2, y + height / 2))).toBe(true);
    await page.press('{Escape}');
    expect(page.host.isOpen()).toBe(true);
    page.host.spinner.hide();
    await gone(page);
    expect(document.activeElement).toBe(el('#in'));
    await page.press('{Escape}');
    await vi.waitFor(() => expect(page.host.isOpen()).toBe(false));
  });

  it('gives focus back when the dialog under it has closed first', async () => {
    const page = await Page.open(Host);
    el('#save').focus();
    page.host.isOpen.set(true);
    await page.settle();
    el('#in').focus();
    page.host.spinner.show();
    await page.settle();
    page.host.isOpen.set(false);
    await vi.waitFor(() => expect(el('dialog[bsDialog]').matches(':modal')).toBe(false));
    expect(global().contains(document.activeElement)).toBe(true);
    page.host.spinner.hide();
    await gone(page);
    expect(document.activeElement).toBe(el('#save'));
  });

  it('stays when it is needed again at once', async () => {
    const page = await Page.open(Host);
    page.host.spinner.show();
    await page.settle();
    const overlay = global();
    // A busy WebKit sometimes draws nothing for longer than the usual second.
    const isThere = () =>
      vi.waitFor(() => expect(getComputedStyle(overlay).opacity).toBe('1'), 10_000);
    // Until it is there, it has nothing to fade.
    await isThere();
    page.host.spinner.hide();
    await page.settle();
    page.host.spinner.show();
    await page.settle();
    await wait(300);
    expect(all()).toEqual([overlay]);
    expect(overlay.matches(':modal')).toBe(true);
    await isThere();
  });

  it('leaves toasts usable', async () => {
    const page = await Page.open(Host);
    page.host.spinner.show();
    const toast = TestBed.inject(BsToastService).show('Saved', { autohide: false });
    await page.settle();
    expect(global().contains(el('.toast'))).toBe(true);
    page.host.spinner.hide();
    await page.settle();
    expect(document.querySelector('.toast')).not.toBeNull();
    await page.click('.toast .btn-close');
    await toast.hidden;
  });

  it('does not flash when the work is quick', async () => {
    const page = await Page.open(Host);
    const { spinner } = page.host;
    spinner.show('global', { delay: 100 });
    await page.settle();
    expect(all()).toEqual([]);
    spinner.hide();
    await wait(150);
    await page.settle();
    expect(all()).toEqual([]);
    spinner.show('global', { delay: 100 });
    spinner.show('global', { delay: 100 });
    await wait(130);
    await page.settle();
    expect(all()).toHaveLength(1);
    spinner.hide('global', { force: true });
    await page.settle();
  });

  it('changes its text while it is shown', async () => {
    const page = await Page.open(Host);
    const step = signal(1);
    page.host.spinner.show('global', { text: () => `Step ${step()} of 3` });
    await page.settle();
    expect(status(global()).textContent).toContain('Step 1 of 3');
    expect(global().ariaLabel).toBe('Step 1 of 3');
    step.set(2);
    await page.settle();
    expect(status(global()).textContent).toContain('Step 2 of 3');
    page.host.spinner.hide();
    await page.settle();
  });

  it.each([
    ['border', '.spinner-border'],
    ['grow', '.spinner-grow'],
    ['dots', '.dots i'],
    ['bars', '.bars i'],
  ] as const)('can be drawn as %s, in three sizes and a color', async (type, selector) => {
    const page = await Page.open(Host);
    const { spinner } = page.host;
    const heights = [];
    for (const size of ['sm', 'md', 'lg'] as const) {
      spinner.show('global', { type, size, variant: 'danger' });
      await page.settle();
      const sign = global().querySelector<HTMLElement>(selector)!;
      heights.push(sign.offsetHeight);
      expect(sign.getAnimations().length).toBe(1);
      const probe = document.body.appendChild(document.createElement('i'));
      probe.className = 'theme-danger';
      probe.style.color = 'var(--bs-theme-fg)';
      expect(getComputedStyle(sign).color).toBe(getComputedStyle(probe).color);
      probe.remove();
      spinner.hide();
      await page.settle();
    }
    expect(heights[0]).toBeGreaterThan(3);
    expect(heights[1]).toBeGreaterThan(heights[0]);
    expect(heights[2]).toBeGreaterThan(heights[1]);
  });

  it('may have a sign of your own, blur and less of a backdrop', async () => {
    const page = await Page.open(Host);
    const { spinner, plane } = page.host;
    spinner.show('global', { template: plane(), blur: true, backdropOpacity: 0 });
    await page.settle();
    expect(global().querySelector('.plane')!.textContent).toBe('Plane');
    expect(global().querySelector('.spinner-border')).toBeNull();
    const { backdropFilter, backgroundColor } = getComputedStyle(global());
    expect(backdropFilter).toContain('blur');
    expect(backgroundColor).toMatch(/ 0\)$|transparent/);
    spinner.hide();
    await page.settle();
  });

  it('takes its defaults and texts from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({ spinner: { type: 'grow', labels: { loading: 'در حال بارگذاری' } } }),
      ],
    });
    const page = await Page.open(Host);
    page.host.spinner.show();
    await page.settle();
    expect(global().querySelector('.spinner-grow')).not.toBeNull();
    expect(status(global()).textContent!.trim()).toBe('در حال بارگذاری');
    page.host.spinner.hide();
    await page.settle();
  });

  it('is gone with the app', async () => {
    const page = await Page.open(Host);
    page.host.spinner.show();
    await page.settle();
    TestBed.resetTestingModule();
    expect(all()).toEqual([]);
    expect(document.documentElement.classList).not.toContain('dialog-open');
  });
});

describe('withSpinner', () => {
  it('shows it for a Promise, and passes on what comes', async () => {
    const page = await Page.open(Host);
    const { spinner } = page.host;
    let finish!: (value: number) => void;
    const result = spinner.withSpinner(new Promise<number>((resolve) => (finish = resolve)), {
      text: 'Saving',
    });
    await page.settle();
    expect(status(global()).textContent).toContain('Saving');
    finish(7);
    expect(await result).toBe(7);
    await gone(page);

    const error = new Error('No');
    await expect(spinner.withSpinner(Promise.reject(error))).rejects.toBe(error);
    expect(spinner.isShown()()).toBe(false);
  });

  it('shows it for an Observable as long as someone listens', async () => {
    const page = await Page.open(Host);
    const { spinner } = page.host;
    const shown = spinner.isShown('prices');
    const source = new Subject<number>();
    const work = spinner.withSpinner(source, { name: 'prices' });
    expect(shown()).toBe(false);
    expect(source.observed).toBe(false);
    const seen: number[] = [];
    const listener = work.subscribe((value) => seen.push(value));
    expect(shown()).toBe(true);
    source.next(1);
    expect(shown()).toBe(true);
    source.complete();
    expect([seen, shown()]).toEqual([[1], false]);
    listener.unsubscribe();

    spinner.withSpinner(NEVER, { name: 'prices' }).subscribe().unsubscribe();
    expect(shown()).toBe(false);
    const error = new Error('No');
    const failed = spinner.withSpinner(
      throwError(() => error),
      { name: 'prices' },
    );
    await expect(firstValueFrom(failed)).rejects.toBe(error);
    expect(shown()).toBe(false);
    expect(await firstValueFrom(spinner.withSpinner(of(3), { name: 'prices' }))).toBe(3);
    expect(shown()).toBe(false);
    await page.settle();
  });
});

describe('[bsSpinner]', () => {
  const named = () => el('#named');

  it('covers its element while its name is shown', async () => {
    const page = await Page.open(Host);
    expect(named().hasAttribute('aria-busy')).toBe(false);
    expect(getComputedStyle(named()).position).toBe('static');
    el('#refresh').focus();
    page.host.spinner.show('prices', { text: 'Loading prices' });
    page.host.spinner.show('other');
    await page.settle();
    expect(all()).toHaveLength(1);
    const [overlay] = all();
    expect(overlay.parentElement).toBe(named());
    for (const side of ['left', 'right', 'top', 'bottom'] as const)
      expect(box(overlay)[side]).toBeCloseTo(box(named())[side], 0);
    expect(getComputedStyle(overlay).borderRadius).toBe('12px');
    expect(named().ariaBusy).toBe('true');
    expect(getComputedStyle(named()).position).toBe('relative');
    await vi.waitFor(() => expect(status(overlay).textContent).toContain('Loading prices'));

    // What it covers cannot be used, but the rest of the page can.
    await page.press('{Enter}');
    const { x, y } = box(el('#refresh'));
    await page.clickAt(x + 5, y + 5);
    expect(page.host.presses).toBe(0);
    await page.click('#save');
    expect(page.host.presses).toBe(1);

    page.host.spinner.hide('prices');
    await page.settle();
    expect(all()).toEqual([]);
    expect(named().hasAttribute('aria-busy')).toBe(false);
    expect(named().style.position).toBe('');
    expect(el('#refresh').inert).toBe(false);
    expect(el('#off').inert, 'as it was').toBe(true);
    await page.click('#refresh');
    expect(page.host.presses).toBe(2);
  });

  it('gives focus back, unless it is somewhere else by now', async () => {
    const page = await Page.open(Host);
    const { spinner } = page.host;
    for (const [move, wanted] of [
      [() => {}, '#refresh'],
      [() => el('#save').focus(), '#save'],
    ] as const) {
      el('#refresh').focus();
      spinner.show('prices');
      await page.settle();
      move();
      spinner.hide('prices');
      await page.settle();
      expect(document.activeElement).toBe(el(wanted));
    }
  });

  it('also blocks what comes while it is shown', async () => {
    const page = await Page.open(Host);
    page.host.spinner.show('prices');
    await page.settle();
    page.host.isMore.set(true);
    await page.settle();
    expect(el('#more').inert).toBe(true);
    page.host.spinner.hide('prices');
    await page.settle();
    expect(el('#more').inert).toBe(false);
  });

  it('remembers what was shown before it came', async () => {
    TestBed.inject(BsSpinnerService).show('prices');
    await Page.open(Host);
    expect(all()).toHaveLength(1);
  });

  it('works without the service, with options of its own', async () => {
    const page = await Page.open(Host, (host) => {
      host.isLoading.set(true);
      host.options.set({ text: 'Wait', type: 'dots' });
    });
    const [overlay] = all();
    expect(overlay.parentElement).toBe(el('#own'));
    expect(overlay.querySelector('.dots')).not.toBeNull();
    await vi.waitFor(() => expect(status(overlay).textContent).toContain('Wait'));
    expect(getComputedStyle(el('#own')).position).toBe('absolute');
    expect(box(overlay).height).toBeCloseTo(150, 0);
    page.host.isLoading.set(false);
    await page.settle();
    expect(all()).toEqual([]);
    page.host.options.set({ delay: 100 });
    page.host.isLoading.set(true);
    await page.settle();
    expect(all()).toEqual([]);
    expect(el('#own').ariaBusy).toBe('true');
    await wait(130);
    await page.settle();
    expect(all()).toHaveLength(1);
  });

  it('may not be called global', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    onTestFinished(() => warn.mockRestore());
    @Component({ imports: [BsSpinner], template: `<div bsSpinner="global">Page</div>` })
    class Global {}
    const page = await Page.open(Global);
    TestBed.inject(BsSpinnerService).show();
    await page.settle();
    expect(all()).toEqual([global()]);
    expect(warn).toHaveBeenCalledOnce();
  });

  it('leaves nothing behind when its element goes', async () => {
    const isThere = signal(true);
    @Component({
      imports: [BsSpinner],
      template: `
        @if (isThere()) {
          <div [bsSpinner]="true">One</div>
        }
      `,
    })
    class Going {
      readonly isThere = isThere;
    }
    const page = await Page.open(Going);
    expect(all()).toHaveLength(1);
    isThere.set(false);
    await page.settle();
    expect(all()).toEqual([]);
  });

  it.each([
    ['light', 'ltr'],
    ['dark', 'rtl'],
  ])('is accessible in %s, %s', async (theme, dir) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    document.documentElement.dir = dir;
    onTestFinished(() => void (document.documentElement.dir = ''));
    const page = await Page.open(Host, (host) => host.isLoading.set(true));
    page.host.spinner.show('prices', { text: 'Loading prices' });
    await page.settle();
    await expectAccessible();
    page.host.spinner.show('global', { text: 'Saving' });
    await page.settle();
    await expectAccessible();
  });

  it.skipIf(server.browser !== 'chromium')('fades in place of moving when told to', async () => {
    const session = cdp() as unknown as { send(method: string, options: object): Promise<void> };
    const reduce = (value: string) =>
      session.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value }],
      });
    onTestFinished(() => reduce(''));
    await reduce('reduce');
    const page = await Page.open(Host, (host) => host.isLoading.set(true));
    for (const type of ['dots', 'bars'] as const) {
      page.host.options.set({ type });
      await page.settle();
      const [animation] = el(`.${type} i`).getAnimations();
      const frames = (animation.effect as KeyframeEffect).getKeyframes();
      expect(frames.some(({ opacity }) => opacity !== undefined && opacity !== '1')).toBe(true);
      expect(frames.some(({ transform }) => transform && transform !== 'none')).toBe(false);
    }
  });
});
