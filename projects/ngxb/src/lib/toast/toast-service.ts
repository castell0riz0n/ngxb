import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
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
import {
  BsToast,
  BsToastBehavior,
  BsToastConfig,
  BsToastDismiss,
  BsToastPlacement,
  BsToastVariant,
} from './toast';

export interface BsToastAction {
  label: string;
  run: (toast: BsToastRef) => void;
  /** Whether the toast stays afterwards. Default false. */
  keepOpen?: boolean;
}

export interface BsToastOptions extends BsToastBehavior {
  /** Default `'neutral'`. */
  variant?: BsToastVariant;
  /** Fills it with the colour of the variant. Default false. */
  solid?: boolean;
  /** A template, or false for none. By default every variant has one, except neutral. */
  icon?: boolean | TemplateRef<unknown>;
  /** A button beside the text. */
  action?: BsToastAction;
  /** Default: the one in the settings. */
  placement?: BsToastPlacement;
  /** A title, with a button to close it. */
  header?: string;
  /** `'assertive'` interrupts what a screen reader is saying. Only danger does by default. */
  politeness?: 'polite' | 'assertive';
  /** Classes to add to the `.toast`. */
  toastClass?: string;
  /** Where a component gets its services from. Default: the root of the app. */
  injector?: Injector;
}

/** A toast that the service shows. */
export class BsToastRef {
  /** Not while it waits for its turn. */
  readonly isOpen: Signal<boolean>;

  constructor(
    private readonly toast: BsToast,
    /** Settles once it is gone. Never fails. */
    readonly hidden: Promise<void>,
    private readonly callOff: () => void,
  ) {
    this.isOpen = toast.open.asReadonly();
  }

  hide(): void {
    this.callOff();
    this.toast.hide();
  }
}

/** A template and a component fill the toast themselves, without an icon or an action. */
export type BsToastContent = string | TemplateRef<{ $implicit: BsToastRef }> | Type<unknown>;

/** Drawn with lines, in a square of 16. */
const ICONS: Record<BsToastVariant, string | null> = {
  success: 'M3.5 8.5l3 3 6-7',
  danger: 'M5.5 2h5L14 5.5v5L10.5 14h-5L2 10.5v-5zM8 5v3.5M8 11v.01',
  warning: 'M8 2.5l6 11H2zM8 6.5v3M8 11.5v.01',
  info: 'M8 2a6 6 0 100 12A6 6 0 108 2M8 7.5V11M8 5v.01',
  neutral: null,
};

interface Entry {
  readonly ref: BsToastRef;
  readonly placement: BsToastPlacement;
  /** Whether it had its turn. */
  isIn: boolean;
  enter(): void;
}

@Component({
  selector: 'ng-component',
  imports: [NgComponentOutlet, NgTemplateOutlet, BsToastDismiss],
  template: `
    <ng-template #close>
      <button type="button" class="btn-close" bsToastDismiss [attr.aria-label]="label"></button>
    </ng-template>
    <ng-template #badge>
      @if (icon(); as icon) {
        <span class="bs-toast-icon" aria-hidden="true">
          @if (isTemplate(icon)) {
            <ng-container [ngTemplateOutlet]="icon" />
          } @else {
            <svg
              width="18"
              height="18"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path [attr.d]="icon" />
            </svg>
          }
        </span>
      }
    </ng-template>
    @if (options().header; as header) {
      <div class="toast-header">
        <ng-container [ngTemplateOutlet]="badge" />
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
        @if (!options().header) {
          <ng-container [ngTemplateOutlet]="badge" />
        }
        <div class="toast-body me-auto">{{ content() }}</div>
        @if (options().action; as action) {
          <button
            type="button"
            class="btn-outline btn-sm bs-toast-action flex-shrink-0 me-3"
            [class.theme-secondary]="(options().variant ?? 'neutral') === 'neutral'"
            (click)="act(action)"
          >
            {{ action.label }}
          </button>
        }
        @if (!options().header) {
          <span class="d-flex me-3"><ng-container [ngTemplateOutlet]="close" /></span>
        }
      </div>
    }
  `,
})
class ToastContents {
  readonly content = input.required<BsToastContent>();
  readonly ref = input.required<BsToastRef>();
  readonly options = input.required<BsToastOptions>();
  protected readonly label = (ɵinjectBsConfig().toast as BsToastConfig)?.closeLabel ?? 'Close';
  private readonly root = inject(ApplicationRef).injector;
  private readonly providers = [{ provide: BsToast, useValue: inject(BsToast) }];
  /** Everything else comes from where the template was written. */
  protected readonly onlyToast = Injector.create({ providers: this.providers });
  protected readonly contents = computed(() =>
    Injector.create({ parent: this.options().injector ?? this.root, providers: this.providers }),
  );
  protected readonly icon = computed(() => {
    const { icon = true, variant = 'neutral' } = this.options();
    return icon === true ? ICONS[variant] : icon;
  });
  protected readonly template = computed(() => {
    const content = this.content();
    return content instanceof TemplateRef ? content : null;
  });
  protected readonly component = computed(() => {
    const content = this.content();
    return typeof content === 'function' ? content : null;
  });

  protected isTemplate(icon: string | TemplateRef<unknown>): icon is TemplateRef<unknown> {
    return icon instanceof TemplateRef;
  }

  protected act(action: BsToastAction): void {
    const ref = this.ref();
    if (!action.keepOpen) ref.hide();
    action.run(ref);
  }
}

/** Shows toasts from code, in the corners of the window. */
@Service()
export class BsToastService {
  private readonly app = inject(ApplicationRef);
  private readonly document = inject(DOCUMENT);
  private readonly stack = inject(BsOverlayStackService);
  private readonly config: BsToastConfig = ɵinjectBsConfig().toast ?? {};
  private readonly containers = signal<ReadonlyMap<BsToastPlacement, HTMLElement>>(new Map());
  private readonly entries = signal<readonly Entry[]>([]);

  /** In the order they were shown. */
  readonly toasts: Signal<readonly BsToastRef[]> = computed(() =>
    this.entries().flatMap(({ ref }) => (ref.isOpen() ? ref : [])),
  );

  constructor() {
    // Outside the topmost modal dialog, nothing can be pressed or is read to anyone. A server puts
    // it nowhere: the app in the browser would not know of it, and show a toast of its own.
    afterRenderEffect(() => {
      const parent = this.stack.topModal() ?? this.document.body;
      this.entries();
      for (const container of this.containers().values()) {
        if (container.parentNode !== parent) parent.appendChild(container);
        if (!container.matches(':popover-open')) container.showPopover();
        showNewest(container);
      }
    });
    inject(DestroyRef).onDestroy(() => {
      for (const container of this.containers().values()) container.remove();
    });
  }

  /** Where there are already `maxVisible`, it waits until one of them has gone. */
  show(content: BsToastContent, options: BsToastOptions = {}): BsToastRef {
    const toastClass = options.toastClass ?? this.config.toastClass ?? '';
    const placement = options.placement ?? this.config.placement ?? 'bottom-end';
    const container = this.ensureContainer(placement);
    const element = this.document.createElement('div');
    const hasRoom = this.hasRoom(placement);
    if (hasRoom) container.appendChild(element);
    const component = createComponent(ToastContents, {
      hostElement: element,
      environmentInjector: this.app.injector,
      bindings: [
        inputBinding('content', () => content),
        inputBinding('ref', () => ref),
        inputBinding('options', () => options),
      ],
      directives: [
        {
          type: BsToast,
          bindings: [
            inputBinding('open', () => hasRoom),
            inputBinding('autohide', () => options.autohide),
            inputBinding('delay', () => options.delay),
            inputBinding('animation', () => options.animation),
            inputBinding('progress', () => options.progress),
            inputBinding('variant', () => options.variant ?? 'neutral'),
            inputBinding('politeness', () => options.politeness),
          ],
        },
      ],
    });
    // Angular replaces the classes of an element that it takes over.
    element.classList.add(...toastClass.split(/\s+/).filter(Boolean));
    element.classList.toggle('bs-toast-solid', !!options.solid);
    element.classList.toggle('toast-translucent', !!this.config.blur && !options.solid);
    const toast = component.injector.get(BsToast);
    toast.hidden.subscribe(() => component.destroy());
    // Once its class is drawn: until then, WebKit measures it as still coming in.
    toast.shown.subscribe(() =>
      afterNextRender({ write: () => showNewest(container) }, { injector: this.app.injector }),
    );
    const hidden = new Promise<void>((resolve) =>
      component.onDestroy(() => {
        element.remove();
        this.entries.update((entries) => entries.filter((other) => other !== entry));
        resolve();
        const next = untracked(this.entries).find(
          (one) => one.placement === placement && !one.isIn,
        );
        if (next && this.hasRoom(placement)) next.enter();
      }),
    );
    const ref: BsToastRef = new BsToastRef(toast, hidden, () => {
      if (!entry.isIn) component.destroy();
    });
    const entry: Entry = {
      ref,
      placement,
      isIn: hasRoom,
      enter: () => {
        entry.isIn = true;
        container.appendChild(element);
        toast.open.set(true);
      },
    };
    this.app.attachView(component.hostView);
    try {
      component.changeDetectorRef.detectChanges();
    } catch (error) {
      component.destroy();
      throw error;
    }
    this.entries.update((entries) => [...entries, entry]);
    return ref;
  }

  /** Hides all of them, also those that wait. */
  clear(): void {
    for (const { ref } of untracked(this.entries)) ref.hide();
  }

  private hasRoom(placement: BsToastPlacement): boolean {
    const isIn = (entry: Entry) => entry.isIn && entry.placement === placement;
    return untracked(this.entries).filter(isIn).length < (this.config.maxVisible ?? 5);
  }

  /** A popover, so that it lies over everything and no dialog can cut it off. */
  private ensureContainer(placement: BsToastPlacement): HTMLElement {
    const containers = untracked(this.containers);
    const existing = containers.get(placement);
    if (existing) return existing;
    const container = this.document.createElement('div');
    const [block, inline] = placement.split('-');
    container.className = `toast-container bs-toasts bs-toasts-${block} bs-toasts-${inline}`;
    container.classList.toggle('bs-toasts-stack', !!this.config.stack);
    container.popover = 'manual';
    this.containers.set(new Map(containers).set(placement, container));
    return container;
  }
}

/** The last one, where they do not all fit. What still slides counts as if it were in its place. */
function showNewest(container: HTMLElement): void {
  const last = container.lastElementChild as HTMLElement | null;
  if (last) container.scrollTop = last.offsetTop + last.offsetHeight + 16 - container.clientHeight;
}
