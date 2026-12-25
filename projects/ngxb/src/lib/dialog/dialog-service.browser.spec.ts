import {
  Component,
  effect,
  inject,
  input,
  model,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { el, Page } from '../../../testing/dom';
import { BsActiveDialog, BsDialogClose, BsDialogRef, BsDialogService } from './public-api';

@Component({
  selector: 'app-rename',
  imports: [BsDialogClose],
  template: `
    <div class="dialog-header">
      <h2 class="dialog-title">Rename {{ name() }}</h2>
    </div>
    <div class="dialog-body">
      {{ text() }}
      <div [style.height.px]="extra()"></div>
    </div>
    <div class="dialog-footer">
      <button id="ok" (click)="active.close(name().length)">OK</button>
      <button id="cancel" [bsDialogClose]="-1">Cancel</button>
    </div>
  `,
})
class Rename {
  readonly name = input.required<string>();
  readonly text = input('', { alias: 'body', transform: (value: number) => `No. ${value}` });
  readonly extra = model(0);
  readonly notAnInput = signal(0);
  protected readonly active = inject<BsActiveDialog<number>>(BsActiveDialog);
  static destroyed = 0;
  ngOnDestroy(): void {
    Rename.destroyed++;
  }
}

@Component({
  template: `
    <button id="opener" tabindex="0">Open</button>
    <ng-template #content let-dialog>
      <div class="dialog-body">{{ count() }}</div>
      <button id="done" (click)="dialog.close('done')">Done</button>
    </ng-template>
  `,
})
class Host {
  readonly dialogs = inject(BsDialogService);
  readonly count = signal(1);
  readonly content =
    viewChild.required<TemplateRef<{ $implicit: BsActiveDialog<string> }>>('content');
}

const dialog = () => el<HTMLDialogElement>('dialog');

describe('BsDialogService', () => {
  let page: Page<Host>;
  let service: BsDialogService;
  beforeEach(async () => {
    page = await Page.open(Host);
    service = page.host.dialogs;
    el('#opener').focus();
  });
  afterEach(() => vi.waitFor(() => expect(dialog()).toBeNull()));

  it('makes the dialog itself the host of a component, so Bootstrap lays it out', async () => {
    const ref = service.open(Rename, {
      inputs: { name: 'Ada', text: 7, extra: 3000 },
      scrollable: true,
    });
    await page.settle();
    expect([...dialog().children].map((child) => child.className)).toEqual([
      'dialog-header',
      'dialog-body',
      'dialog-footer',
    ]);
    expect(getComputedStyle(dialog()).display).toBe('flex');
    // Only the body scrolls: the footer stays on screen.
    expect(el('.dialog-body').scrollHeight).toBeGreaterThan(el('.dialog-body').clientHeight);
    expect(el('.dialog-footer').getBoundingClientRect().bottom).toBeLessThan(innerHeight);
    expect(el('.dialog-title').textContent).toBe('Rename Ada');
    expect(el('.dialog-body').textContent!.trim()).toBe('No. 7');
    expect(ref.componentInstance).toBeInstanceOf(Rename);
    expect(ref.element).toBe(dialog());
    ref.dismiss();
  });

  it('gives the value the component closes with, and cleans up', async () => {
    Rename.destroyed = 0;
    const ref: BsDialogRef<Rename, number> = service.open(Rename, { inputs: { name: 'Ada' } });
    expect(ref.isOpen()).toBe(true);
    expect(service.openDialogs()).toEqual([ref]);
    await page.click('#ok');
    expect(ref.isOpen()).toBe(false);
    expect(await ref.result).toEqual({ closed: true, value: 3 });
    expect(dialog()).toBeNull();
    expect(Rename.destroyed).toBe(1);
    expect(service.openDialogs()).toEqual([]);
    expect(document.activeElement).toBe(el('#opener'));
  });

  it('lets [bsDialogClose] work inside a component', async () => {
    const ref = service.open(Rename, { inputs: { name: 'Ada' } });
    await page.click('#cancel');
    expect(await ref.result).toEqual({ closed: true, value: -1 });
  });

  it('gives an answer even when it is closed before it was drawn', async () => {
    const ref = service.open(page.host.content());
    ref.close('early');
    expect(await ref.result).toEqual({ closed: true, value: 'early' });
  });

  it('gives the reason when it is dismissed', async () => {
    const ref = service.open(Rename, { inputs: { name: 'Ada' } });
    await page.settle();
    await page.press('{Escape}');
    expect(await ref.result).toEqual({ closed: false, reason: 'escape' });
  });

  it('opens a template, which stays live', async () => {
    const ref = service.open(page.host.content());
    await page.settle();
    expect(ref.componentInstance).toBeNull();
    expect(el('.dialog-body').textContent!.trim()).toBe('1');
    page.host.count.set(2);
    await page.settle();
    expect(el('.dialog-body').textContent!.trim()).toBe('2');
    await page.click('#done');
    expect(await ref.result).toEqual({ closed: true, value: 'done' });
  });

  it('sets classes and ARIA attributes', async () => {
    const ref = service.open(page.host.content(), {
      size: 'lg',
      fullscreen: 'md',
      dialogClass: 'mine dialog-slide-up',
      animation: false,
      ariaLabel: 'Rename',
      ariaDescribedBy: 'x',
    });
    expect(dialog().className.split(' ').sort()).toEqual([
      'dialog',
      'dialog-instant',
      'dialog-lg',
      'dialog-slide-up',
      'md-down:dialog-fullscreen',
      'mine',
    ]);
    expect(dialog().ariaLabel).toBe('Rename');
    expect(dialog().getAttribute('aria-describedby')).toBe('x');
    ref.dismiss();
  });

  it('dismissAll() closes all, and each may refuse', async () => {
    let answer = false;
    const first = service.open(page.host.content(), { beforeDismiss: () => answer });
    const second = service.open(page.host.content());
    service.dismissAll('leaving');
    expect(await second.result).toEqual({ closed: false, reason: 'leaving' });
    expect(service.openDialogs()).toEqual([first]);
    answer = true;
    service.dismissAll('leaving');
    expect(await first.result).toEqual({ closed: false, reason: 'leaving' });
  });

  it('dismissAll() in an effect leaves those that come later', async () => {
    service.open(page.host.content());
    const count = signal(0);
    const leaving = TestBed.runInInjectionContext(() =>
      effect(() => {
        count();
        service.dismissAll();
      }),
    );
    await page.settle();
    const ref = service.open(page.host.content());
    await page.settle();
    expect(ref.isOpen()).toBe(true);
    leaving.destroy();
    service.dismissAll();
  });

  it('opens once from an effect', async () => {
    const wants = signal(true);
    const opening = TestBed.runInInjectionContext(() =>
      effect(() => {
        if (wants()) service.open(page.host.content());
      }),
    );
    await page.settle();
    expect(document.querySelectorAll('dialog')).toHaveLength(1);
    opening.destroy();
    service.dismissAll();
  });

  it('leaves nothing behind when the contents cannot be drawn', () => {
    // It lacks its name.
    expect(() => service.open(Rename)).toThrow();
    expect(dialog()).toBeNull();
  });

  it('is removed with the app', () => {
    service.open(page.host.content());
    TestBed.resetTestingModule();
    expect(dialog()).toBeNull();
    expect(document.documentElement.classList.contains('dialog-open')).toBe(false);
  });

  it('checks inputs against the component', () => {
    const check = () => {
      // @ts-expect-error: a name must be text
      service.open(Rename, { inputs: { name: 1 } });
      // @ts-expect-error: not an input
      service.open(Rename, { inputs: { notAnInput: 1 } });
      service.open(Rename, { inputs: { extra: 1 } });
    };
    expect(check).toBeTypeOf('function');
  });
});
