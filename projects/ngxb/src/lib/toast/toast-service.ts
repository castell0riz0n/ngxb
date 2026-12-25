import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ApplicationRef,
  Component,
  computed,
  createComponent,
  DestroyRef,
  DOCUMENT,
  inject,
  Injector,
  input,
  inputBinding,
  Service,
  Signal,
  signal,
  TemplateRef,
  Type,
  untracked,
} from '@angular/core';
import { BsOverlayStackService, ɵinjectBsConfig } from '@whiteink/ngxb';
import { BsToast, BsToastBehavior, BsToastConfig, BsToastDismiss } from './toast';

export interface BsToastOptions extends BsToastBehavior {
  /** A title, with a button to close it. */
  header?: string;
  /** `'assertive'` interrupts what a screen reader is saying. Default `'polite'`. */
  politeness?: 'polite' | 'assertive';
  /** Classes to add to the `.toast`. */
  toastClass?: string;
  /** Where a component gets its services from. Default: the root of the app. */
  injector?: Injector;
}

/** A toast that the service shows. */
export class BsToastRef {
  readonly isOpen: Signal<boolean>;

  constructor(
    private readonly toast: BsToast,
    /** Settles once it is gone. Never fails. */
    readonly hidden: Promise<void>,
  ) {
    this.isOpen = toast.open.asReadonly();
  }

  hide(): void {
    this.toast.hide();
  }
}

/** A template and a component fill the toast themselves. */
export type BsToastContent = string | TemplateRef<{ $implicit: BsToastRef }> | Type<unknown>;

@Component({
  selector: 'ng-component',
  imports: [NgComponentOutlet, NgTemplateOutlet, BsToastDismiss],
  template: `
    <ng-template #close>
      <button type="button" class="btn-close" bsToastDismiss [attr.aria-label]="label"></button>
    </ng-template>
    @if (header(); as header) {
      <div class="toast-header">
        <strong class="me-auto">{{ header }}</strong>
        <ng-container [ngTemplateOutlet]="close" />
      </div>
    }
    @if (template(); as template) {
      <ng-container
        [ngTemplateOutlet]="template"
        [ngTemplateOutletContext]="{ $implicit: ref() }"
        [ngTemplateOutletInjector]="onlyToast"
      />
    } @else if (component(); as component) {
      <ng-container [ngComponentOutlet]="component" [ngComponentOutletInjector]="contents()" />
    } @else {
      <div class="d-flex align-items-center">
        <div class="toast-body me-auto">{{ content() }}</div>
        @if (!header()) {
          <span class="d-flex me-3"><ng-container [ngTemplateOutlet]="close" /></span>
        }
      </div>
    }
  `,
})
class ToastContents {
  readonly content = input.required<BsToastContent>();
  readonly ref = input.required<BsToastRef>();
  readonly header = input<string>();
  readonly injector = input<Injector>();
  protected readonly label = (ɵinjectBsConfig().toast as BsToastConfig)?.closeLabel ?? 'Close';
  private readonly root = inject(ApplicationRef).injector;
  private readonly providers = [{ provide: BsToast, useValue: inject(BsToast) }];
  /** Everything else comes from where the template was written. */
  protected readonly onlyToast = Injector.create({ providers: this.providers });
  protected readonly contents = computed(() =>
    Injector.create({ parent: this.injector() ?? this.root, providers: this.providers }),
  );
  protected readonly template = computed(() => {
    const content = this.content();
    return content instanceof TemplateRef ? content : null;
  });
  protected readonly component = computed(() => {
    const content = this.content();
    return typeof content === 'function' ? content : null;
  });
}

/** Shows toasts from code, in one corner of the window. */
@Service()
export class BsToastService {
  private readonly app = inject(ApplicationRef);
  private readonly document = inject(DOCUMENT);
  private readonly stack = inject(BsOverlayStackService);
  private readonly config: BsToastConfig = ɵinjectBsConfig().toast ?? {};
  private readonly container = signal<HTMLElement | null>(null);
  private readonly refs = signal<readonly BsToastRef[]>([]);

  /** In the order they were shown. */
  readonly toasts: Signal<readonly BsToastRef[]> = computed(() =>
    this.refs().filter((ref) => ref.isOpen()),
  );

  constructor() {
    // Outside the topmost modal dialog, nothing can be pressed or is read to anyone. A server puts
    // it nowhere: the app in the browser would not know of it, and show a toast of its own.
    afterRenderEffect(() => {
      const container = this.container();
      const parent = this.stack.topModal() ?? this.document.body;
      if (!container) return;
      if (container.parentNode !== parent) parent.append(container);
      if (!container.matches(':popover-open')) container.showPopover();
      // The newest is the last.
      this.refs();
      container.scrollTop = container.scrollHeight;
    });
    inject(DestroyRef).onDestroy(() => this.container()?.remove());
  }

  show(content: BsToastContent, options: BsToastOptions = {}): BsToastRef {
    const { header, injector, toastClass = '', politeness = 'polite' } = options;
    const element = this.document.createElement('div');
    this.ensureContainer().appendChild(element);
    const component = createComponent(ToastContents, {
      hostElement: element,
      environmentInjector: this.app.injector,
      bindings: [
        inputBinding('content', () => content),
        inputBinding('ref', () => ref),
        inputBinding('header', () => header),
        inputBinding('injector', () => injector),
      ],
      directives: [
        {
          type: BsToast,
          bindings: [
            inputBinding('open', () => true),
            inputBinding('autohide', () => options.autohide),
            inputBinding('delay', () => options.delay),
            inputBinding('animation', () => options.animation),
            inputBinding('politeness', () => politeness),
          ],
        },
      ],
    });
    // Angular replaces the classes of an element that it takes over.
    element.classList.add(...toastClass.split(/\s+/).filter(Boolean));
    const toast = component.injector.get(BsToast);
    toast.hidden.subscribe(() => component.destroy());
    const hidden = new Promise<void>((resolve) =>
      component.onDestroy(() => {
        element.remove();
        this.refs.update((refs) => refs.filter((other) => other !== ref));
        resolve();
      }),
    );
    const ref: BsToastRef = new BsToastRef(toast, hidden);
    this.app.attachView(component.hostView);
    try {
      component.changeDetectorRef.detectChanges();
    } catch (error) {
      component.destroy();
      throw error;
    }
    this.refs.update((refs) => [...refs, ref]);
    return ref;
  }

  /** Hides all of them. */
  clear(): void {
    for (const ref of untracked(this.toasts)) ref.hide();
  }

  /** A popover, so that it lies over everything and no dialog can cut it off. */
  private ensureContainer(): HTMLElement {
    const existing = untracked(this.container);
    if (existing) return existing;
    const container = this.document.createElement('div');
    container.className = 'toast-container';
    container.popover = 'manual';
    const [block, inline] = (this.config.placement ?? 'bottom-end').split('-');
    Object.assign(container.style, {
      position: 'fixed',
      insetBlock: block === 'top' ? '0 auto' : 'auto 0',
      insetInline: { start: '0 auto', center: '0', end: 'auto 0' }[inline],
      // What browsers give a popover, and Bootstrap does not take away.
      margin: inline === 'center' ? '0 auto' : '0',
      padding: '1rem',
      border: '0',
      background: 'none',
      maxHeight: '100%',
    });
    this.container.set(container);
    return container;
  }
}
