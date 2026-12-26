import { isPlatformBrowser } from '@angular/common';
import {
  afterRenderEffect,
  ApplicationRef,
  ComponentRef,
  computed,
  createComponent,
  DestroyRef,
  Directive,
  DirectiveWithBindings,
  DOCUMENT,
  inject,
  inputBinding,
  PLATFORM_ID,
  Service,
  Signal,
  signal,
  TemplateRef,
  untracked,
} from '@angular/core';
import { BsDialogBehavior, ɵDialogBase, ɵinjectBsConfig } from '@whiteink/ngxb';
import { defer, finalize, isObservable, Observable } from 'rxjs';
import { GLOBAL, SpinnerOverlay } from './spinner-overlay';
import type { BsSpinnerType } from './spinner-sign';

export interface BsSpinnerLook {
  /** Default `'border'`. */
  type?: BsSpinnerType;
  /** Default `'md'`. */
  size?: 'sm' | 'md' | 'lg';
  /** A color of Bootstrap, such as `primary`. */
  variant?: string;
  /** Blurs what is under it. */
  blur?: boolean;
  /** From 0 to 1, how much it hides what is under it. Default 0.85. */
  backdropOpacity?: number;
  /** Milliseconds before it appears, so that quick work does not make it flash. */
  delay?: number;
}

export interface BsSpinnerOptions extends BsSpinnerLook {
  /** Stands under the spinner. A function is read as a signal, so the text can change. */
  text?: string | (() => string);
  /** Takes the place of the spinner, but not of the text. */
  template?: TemplateRef<unknown>;
}

export interface BsSpinnerLabels {
  /** For screen readers, where there is no text. */
  loading: string;
}

export interface BsSpinnerConfig extends BsSpinnerLook {
  labels?: Partial<BsSpinnerLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    spinner?: BsSpinnerConfig;
  }
}

interface Channel {
  /** How many have shown it and not hidden it. */
  readonly count: number;
  readonly options: BsSpinnerOptions;
  /** Whether its delay is over. */
  readonly isIn: boolean;
  readonly timer?: ReturnType<typeof setTimeout>;
}

/** Neither Escape nor a press closes it, or what is under it. */
@Directive()
class SpinnerDialog extends ɵDialogBase {
  protected readonly settings: BsDialogBehavior = { backdrop: 'static', keyboard: false };
  protected readonly staticClass = 'bs-spinner-static';
  protected readonly isModal = () => true;
  protected readonly locksScroll = () => true;
}

/** Shows that something is going on, over the page or over an element with `[bsSpinner]`. */
@Service()
export class BsSpinnerService {
  private readonly app = inject(ApplicationRef);
  private readonly document = inject(DOCUMENT);
  private readonly config = ɵinjectBsConfig().spinner;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly channels = signal<ReadonlyMap<string, Channel>>(new Map());
  private overlay?: ComponentRef<unknown>;

  constructor() {
    const isShown = this.isShown();
    afterRenderEffect(() => {
      if (isShown() && !this.overlay) untracked(() => this.cover());
    });
    inject(DestroyRef).onDestroy(() => {
      for (const { timer } of this.channels().values()) clearTimeout(timer);
    });
  }

  /** Shows it until `hide` was called as often as this. The latest options hold. */
  show(name = GLOBAL, options: BsSpinnerOptions = {}): void {
    if (!this.isBrowser) return;
    const { count = 0, isIn, timer } = untracked(this.channels).get(name) ?? {};
    const delay = options.delay ?? this.config?.delay ?? 0;
    const isWaiting = !count && delay > 0;
    this.write(name, {
      count: count + 1,
      options,
      isIn: count ? isIn! : !isWaiting,
      timer: isWaiting ? setTimeout(() => this.enter(name), delay) : timer,
    });
  }

  /** With `force`, it goes even if others still need it. */
  hide(name = GLOBAL, { force = false }: { force?: boolean } = {}): void {
    const channel = untracked(this.channels).get(name);
    if (!channel) return;
    if (channel.count > 1 && !force) {
      this.write(name, { ...channel, count: channel.count - 1 });
      return;
    }
    clearTimeout(channel.timer);
    this.write(name);
  }

  /** Whether it can be seen, so not during its `delay`. */
  isShown(name = GLOBAL): Signal<boolean> {
    return computed(() => !!this.channels().get(name)?.isIn);
  }

  /** @internal */
  optionsOf(name: string): BsSpinnerOptions | undefined {
    return this.channels().get(name)?.options;
  }

  /** Shows it until the Promise settles, or while someone listens to the Observable. */
  withSpinner<T>(work: Promise<T>, options?: BsSpinnerOptions & { name?: string }): Promise<T>;
  withSpinner<T>(
    work: Observable<T>,
    options?: BsSpinnerOptions & { name?: string },
  ): Observable<T>;
  withSpinner<T>(
    work: Promise<T> | Observable<T>,
    { name, ...options }: BsSpinnerOptions & { name?: string } = {},
  ): Promise<T> | Observable<T> {
    const hide = () => this.hide(name);
    if (isObservable(work)) {
      return defer(() => {
        this.show(name, options);
        return work.pipe(finalize(hide));
      });
    }
    this.show(name, options);
    return work.finally(hide);
  }

  private enter(name: string): void {
    this.write(name, { ...untracked(this.channels).get(name)!, isIn: true });
  }

  private write(name: string, channel?: Channel): void {
    const channels = new Map(untracked(this.channels));
    if (channel) channels.set(name, channel);
    else channels.delete(name);
    this.channels.set(channels);
  }

  /** Makes the page unusable until it is hidden. */
  private cover(): void {
    const element = this.document.createElement('dialog');
    this.document.body.append(element);
    const isShown = this.isShown();
    this.overlay = this.draw(element, () => this.optionsOf(GLOBAL) ?? {}, [
      { type: SpinnerDialog, bindings: [inputBinding('open', isShown)] },
    ]);
    this.overlay.injector.get(SpinnerDialog).hidden.subscribe(() => this.overlay?.destroy());
    this.overlay.onDestroy(() => (this.overlay = undefined));
  }

  /** @internal */
  draw(
    element: HTMLElement,
    options: () => BsSpinnerOptions,
    directives: DirectiveWithBindings<unknown>[] = [],
  ): ComponentRef<unknown> {
    const component = createComponent(SpinnerOverlay, {
      hostElement: element,
      environmentInjector: this.app.injector,
      bindings: [inputBinding('options', options)],
      directives,
    });
    // Angular replaces the classes of an element that it takes over.
    element.classList.add('bs-spinner-overlay');
    component.onDestroy(() => element.remove());
    this.app.attachView(component.hostView);
    component.changeDetectorRef.detectChanges();
    return component;
  }
}
