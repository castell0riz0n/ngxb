import {
  Component,
  effect,
  inject,
  InjectionToken,
  Injector,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { BsDialog } from '@whiteink/ngxb/dialog';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import {
  BsToast,
  BsToastDismiss,
  BsToastPlacement,
  BsToastRef,
  BsToastService,
} from './public-api';

const TRIP = new InjectionToken<string>('trip');

@Component({
  selector: 'app-news',
  template: `<div class="toast-body">
    {{ trip }}
    <button id="done" class="btn-outline" tabindex="0" (click)="toast.hide()">Done</button>
  </div>`,
})
class News {
  protected readonly toast = inject(BsToast);
  protected readonly trip = inject(TRIP);
}

@Component({
  imports: [BsDialog, BsToastDismiss],
  template: `
    <h1>Trips</h1>
    <button id="opener" class="btn-outline" tabindex="0">Open</button>
    <dialog bsDialog aria-label="First" [(open)]="first" [animation]="false">
      <button id="one" tabindex="0" class="btn-outline">One</button>
    </dialog>
    <dialog bsDialog aria-label="Second" [(open)]="second" [animation]="false">
      <button id="two" tabindex="0" class="btn-outline">Two</button>
    </dialog>
    <dialog bsDialog aria-label="Third" [modal]="false" [(open)]="third" [animation]="false">
      <button tabindex="0" class="btn-outline">Three</button>
    </dialog>
    <ng-template #content let-toast>
      <div class="toast-body">{{ count() }}, {{ toast.isOpen() }}</div>
      <button id="undo" class="btn-outline" tabindex="0" bsToastDismiss>Undo</button>
    </ng-template>
  `,
})
class Host {
  readonly toasts = inject(BsToastService);
  readonly injector = inject(Injector);
  readonly count = signal(1);
  readonly first = signal(false);
  readonly second = signal(false);
  readonly third = signal(false);
  readonly content = viewChild.required<TemplateRef<{ $implicit: BsToastRef }>>('content');
}

const container = () => el('.toast-container');
const shown = () => [...document.querySelectorAll<HTMLElement>('.toast.show')];
const texts = () => shown().map((toast) => toast.textContent?.trim());
/** Until they have come in. Many at once take WebKit on GitHub's computers more than a second. */
const arrived = () =>
  vi.waitFor(() => {
    expect(shown().every((toast) => toast.classList.contains('bs-toast-shown'))).toBe(true);
    expect(shown().flatMap((toast) => toast.getAnimations())).toEqual([]);
  }, 10_000);
const closeButton = () => el('.toast .btn-close');

describe('BsToastService', () => {
  let page: Page<Host>;
  let service: BsToastService;
  const open = async (...providers: ReturnType<typeof provideBsConfig>[]) => {
    TestBed.configureTestingModule({ providers });
    page = await Page.open(Host);
    service = page.host.toasts;
  };
  afterEach(() => {
    document.documentElement.dir = '';
    document.documentElement.removeAttribute('data-bs-theme');
  });

  it('shows a text, with a button to close it', async () => {
    await open();
    const ref = service.show('Saved');
    await page.settle();
    expect(texts()).toEqual(['Saved']);
    expect(ref.isOpen()).toBe(true);
    expect(service.toasts()).toEqual([ref]);
    expect(closeButton().getAttribute('aria-label')).toBe('Close');
    await page.click(closeButton());
    expect(ref.isOpen()).toBe(false);
    expect(service.toasts()).toEqual([]);
    await ref.hidden;
    expect(document.querySelector('.toast')).toBeNull();
  });

  it('shows a header, classes and politeness', async () => {
    await open();
    service.show('Saved', {
      header: 'Trips',
      toastClass: 'theme-primary extra',
      politeness: 'assertive',
    });
    await page.settle();
    const [toast] = shown();
    expect(toast.querySelector('.toast-header')!.textContent).toBe('Trips');
    expect(toast.querySelectorAll('.btn-close')).toHaveLength(1);
    expect(toast.querySelector('.toast-body')!.textContent).toBe('Saved');
    expect([...toast.classList]).toEqual(
      expect.arrayContaining(['toast', 'show', 'theme-primary', 'extra']),
    );
    expect(toast.role).toBe('alert');
  });

  it('shows a template, which stays current and can close it', async () => {
    await open();
    const ref = service.show(page.host.content());
    await page.settle();
    expect(texts()[0]).toContain('1, true');
    page.host.count.set(2);
    await page.settle();
    expect(texts()[0]).toContain('2, true');
    await page.click('#undo');
    await ref.hidden;
    expect(shown()).toEqual([]);
  });

  it('shows a component, which can close it', async () => {
    await open();
    const injector = Injector.create({
      parent: page.host.injector,
      providers: [{ provide: TRIP, useValue: 'Shiraz' }],
    });
    const ref = service.show(News, { injector });
    await page.settle();
    expect(texts()[0]).toContain('Shiraz');
    await page.click('#done');
    await ref.hidden;
    expect(shown()).toEqual([]);
  });

  it('stacks them, and clears them all', async () => {
    await open();
    const refs = [service.show('One'), service.show('Two')];
    await page.settle();
    expect(texts()).toEqual(['One', 'Two']);
    expect(document.querySelectorAll('.toast-container')).toHaveLength(1);
    await arrived();
    const [one, two] = shown().map((toast) => toast.getBoundingClientRect());
    expect(two.top).toBeGreaterThan(one.bottom);
    service.clear();
    await Promise.all(refs.map((ref) => ref.hidden));
    expect(document.querySelector('.toast')).toBeNull();
    service.show('Three');
    await page.settle();
    expect(texts()).toEqual(['Three']);
  });

  it('goes by itself, or not', async () => {
    await open();
    const [short, long] = [
      service.show('Short', { delay: 50 }),
      service.show('Long', { delay: 50, autohide: false }),
    ];
    await short.hidden;
    expect(long.isOpen()).toBe(true);
  });

  it('may be hidden before it was ever drawn', async () => {
    await open();
    const ref = service.show('Never');
    ref.hide();
    await ref.hidden;
    await page.settle();
    expect(document.querySelector('.toast')).toBeNull();
    expect(service.toasts()).toEqual([]);
  });

  it('lets the page through beside the toasts', async () => {
    await open();
    service.show('Saved');
    await page.settle();
    const { left, top } = container().getBoundingClientRect();
    expect(container().contains(document.elementFromPoint(left + 2, top + 2))).toBe(false);
  });

  it('keeps the newest in view when there are too many', async () => {
    await open(provideBsConfig({ toast: { maxVisible: 30 } }));
    for (let i = 0; i < 30; i++) service.show(`No. ${i}`);
    await page.settle();
    await arrived();
    const last = shown().at(-1)!.getBoundingClientRect();
    expect(last.height).toBeGreaterThan(40);
    expect(last.top).toBeGreaterThanOrEqual(0);
    expect(last.bottom).toBeLessThanOrEqual(innerHeight);
    const box = container().getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.bottom).toBeLessThanOrEqual(innerHeight);
  });

  it.each<[BsToastPlacement | undefined, 'ltr' | 'rtl', string]>([
    [undefined, 'ltr', 'right bottom'],
    [undefined, 'rtl', 'left bottom'],
    ['top-start', 'ltr', 'left top'],
    ['top-start', 'rtl', 'right top'],
    ['top-end', 'ltr', 'right top'],
    ['bottom-start', 'ltr', 'left bottom'],
    ['top-center', 'ltr', 'middle top'],
    ['bottom-center', 'rtl', 'middle bottom'],
  ])('at %s in %s lies in its corner of the window', async (placement, dir, corner) => {
    document.documentElement.dir = dir;
    await open(provideBsConfig({ toast: { placement } }));
    service.show('Saved');
    await page.settle();
    await arrived();
    const { left, right, top, bottom } = shown()[0].getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const isAt = (gap: number) => Math.abs(gap - 16) < 1;
    const found = [
      isAt(left) && 'left',
      isAt(width - right) && 'right',
      Math.abs(left - (width - right)) < 2 && 'middle',
      isAt(top) && 'top',
      isAt(innerHeight - bottom) && 'bottom',
    ];
    // On a narrow window it touches both sides.
    expect(found.filter(Boolean).join(' ')).toContain(corner.split(' ')[1]);
    expect(found).toContain(corner.split(' ')[0]);
  });

  it('can be used while a modal dialog is open', async () => {
    await open();
    page.host.first.set(true);
    await page.settle();
    const ref = service.show('Saved');
    await page.settle();
    expect(container().parentElement!.ariaLabel).toBe('First');
    expect(container().closest('[inert]')).toBeNull();
    await page.click(closeButton());
    await ref.hidden;
    expect(page.host.first()).toBe(true);
  });

  it('follows the topmost modal dialog', async () => {
    await open();
    service.show('Saved', { autohide: false });
    await page.settle();
    const parent = () => container().parentElement!.ariaLabel ?? container().parentElement!.tagName;
    const top = () => shown()[0].getBoundingClientRect().top;
    await arrived();
    const place = top();
    const isOnTop = () => {
      const { x, y } = closeButton().getBoundingClientRect();
      return document.elementFromPoint(x + 5, y + 5) === closeButton();
    };
    const seen: string[] = [];
    for (const step of [
      () => {},
      () => page.host.first.set(true),
      () => page.host.second.set(true),
      () => page.host.second.set(false),
      () => page.host.first.set(false),
      () => page.host.third.set(true),
    ]) {
      step();
      await page.settle();
      await vi.waitFor(() => expect(isOnTop()).toBe(true));
      expect(top()).toBeCloseTo(place, 0);
      seen.push(parent());
    }
    expect(seen).toEqual(['BODY', 'First', 'Second', 'First', 'BODY', 'BODY']);
  });

  it('still goes by itself after it moved from under the mouse', async () => {
    await open();
    const ref = service.show('Saved', { delay: 300 });
    await page.settle();
    shown()[0].dispatchEvent(new MouseEvent('mouseenter'));
    page.host.first.set(true);
    await page.settle();
    await ref.hidden;
    expect(shown()).toEqual([]);
  });

  it('survives a dialog that is destroyed around it', async () => {
    await open();
    page.host.first.set(true);
    await page.settle();
    service.show('Saved', { autohide: false });
    await page.settle();
    page.fixture.destroy();
    await vi.waitFor(() => expect(container()?.parentElement).toBe(document.body));
    expect(texts()).toEqual(['Saved']);
  });

  it('takes the name of the button from the settings', async () => {
    await open(provideBsConfig({ toast: { closeLabel: 'بستن' } }));
    service.show('Saved');
    await page.settle();
    expect(closeButton().getAttribute('aria-label')).toBe('بستن');
  });

  it('shows one, and hides only those there are, from an effect', async () => {
    await open();
    const error = signal('Not saved');
    const effects = TestBed.runInInjectionContext(() => [
      effect(() => void service.show(error())),
      effect(() => service.clear()),
    ]);
    await page.settle();
    await vi.waitFor(() => expect(document.querySelectorAll('.toast')).toHaveLength(0));
    error.set('Not saved again');
    await page.settle();
    expect(shown()).toHaveLength(1);
    effects.forEach((one) => one.destroy());
  });

  it('shows the first one once from an effect', async () => {
    await open();
    TestBed.runInInjectionContext(() => effect(() => void service.show('Not saved')));
    await page.settle();
    expect(shown()).toHaveLength(1);
  });

  it('leaves nothing behind when the contents cannot be drawn', async () => {
    @Component({ template: '{{ broken() }}' })
    class Broken {
      broken(): string {
        throw new Error('broken');
      }
    }
    await open();
    expect(() => service.show(Broken)).toThrow('broken');
    expect(document.querySelector('.toast')).toBeNull();
  });

  it('is gone with the app', async () => {
    await open();
    service.show('Saved');
    await page.settle();
    TestBed.resetTestingModule();
    expect(document.querySelector('.toast-container')).toBeNull();
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    await open();
    service.show('Saved', { autohide: false });
    service.show('Saved', { autohide: false, header: 'Trips' });
    await page.settle();
    await arrived();
    await expectAccessible();
  });
});
