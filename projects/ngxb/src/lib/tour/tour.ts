import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ApplicationRef,
  Component,
  ComponentRef,
  computed,
  createComponent,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  EnvironmentInjector,
  inject,
  input,
  isDevMode,
  Service,
  Signal,
  signal,
  TemplateRef,
  untracked,
} from '@angular/core';
import {
  BsOverlayStackService,
  BsPlacement,
  ɵBsBrowser,
  ɵinjectBsConfig,
  ɵlisten,
  ɵpointArrow,
  ɵPosition,
  ɵtrackPosition,
} from '@whiteink/ngxb';
import { BsStorageService } from '@whiteink/ngxb/services';

export interface BsTourLabels {
  next: string;
  back: string;
  /** Of the button that ends the tour before its last step. */
  skip: string;
  /** Of the button on the last step. */
  done: string;
  progress: (step: number, count: number) => string;
}

export interface BsTourConfig {
  labels?: Partial<BsTourLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    tour?: BsTourConfig;
  }
}

export interface BsTourStep {
  /** The name of a `[bsTourAnchor]`, or what finds the element. */
  target: string | (() => Element | null | undefined);
  title: string;
  text: string | TemplateRef<unknown>;
  /** Default is `'bottom'`. */
  placement?: BsPlacement;
  /** Brings the target onto the page, such as with a navigation. The step waits for it. */
  before?: () => unknown;
}

export interface BsTourOptions {
  /** Under which it is remembered that people have seen it. */
  id?: string;
  /** Not again for those who have seen it. Needs an `id`. */
  once?: boolean;
}

export interface BsTourEnd {
  /** Whether nothing was left to show, and they did not leave before. */
  completed: boolean;
  /** The step that they saw last, from 0, or -1 if there was none. */
  step: number;
}

/** How long a step waits for its target, in milliseconds. */
const PATIENCE = 3000;
/** Between the target and the edge of the light around it. */
const MARGIN = 4;
/** Between the panel and the window, where it lies over its target. */
const PADDING = 8;
const STOPS = 'a[href], button, input, select, textarea, [tabindex="0"]';

let lastId = 0;

/** The step that people see. */
@Component({
  selector: 'ng-component',
  imports: [NgTemplateOutlet],
  template: `
    <div class="popover-arrow" style="position: absolute; direction: ltr"></div>
    <h2 class="popover-header" [id]="id + '-title'">{{ step()?.title }}</h2>
    <div class="popover-body">
      <div [id]="id + '-text'">
        @if (template(); as template) {
          <ng-container [ngTemplateOutlet]="template" />
        } @else {
          {{ step()?.text }}
        }
      </div>
      <div class="foot">
        <!-- In a page of the other direction, "1 of 3" would become "of 3 1". -->
        <bdi class="progress-text" [id]="id + '-progress'">{{ progress() }}</bdi>
        @if (!isLast()) {
          <button type="button" class="btn-text theme-secondary btn-sm" (click)="ref().end()">
            {{ labels().skip }}
          </button>
        }
        @if (index()) {
          <button type="button" class="btn-outline theme-secondary btn-sm" (click)="ref().back()">
            {{ labels().back }}
          </button>
        }
        <button type="button" class="btn-solid theme-primary btn-sm next" (click)="ref().next()">
          {{ isLast() ? labels().done : labels().next }}
        </button>
      </div>
    </div>
  `,
  styles: `
    /* What browsers give a popover, and Bootstrap does not take away. */
    :host {
      width: max-content;
      max-inline-size: min(22rem, 100vw - 1rem);
      margin: 0;
      padding: 0;
      overflow: visible;
    }
    .foot {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      align-items: center;
      margin-block-start: 1rem;
    }
    .progress-text {
      flex: 1;
      color: var(--bs-fg-2);
      white-space: nowrap;
    }
  `,
  host: {
    class: 'popover bs-popover-auto show',
    popover: 'manual',
    role: 'dialog',
    'aria-modal': 'true',
    '[attr.aria-labelledby]': "id + '-title'",
    '[attr.aria-describedby]': "id + '-text ' + id + '-progress'",
  },
})
class TourPanel {
  readonly ref = input.required<BsTourRef>();
  readonly steps = input.required<readonly BsTourStep[]>();
  readonly labels = input.required<BsTourLabels>();
  protected readonly id = `bs-tour-${++lastId}`;
  protected readonly index = computed(() => Math.max(this.ref().step(), 0));
  protected readonly step = computed((): BsTourStep | undefined => this.steps()[this.index()]);
  protected readonly isLast = computed(() => this.index() === this.steps().length - 1);
  protected readonly progress = computed(() =>
    this.labels().progress(this.index() + 1, this.steps().length),
  );
  protected readonly template = computed(() => {
    const text = this.step()?.text;
    return text instanceof TemplateRef ? text : null;
  });
}

/** A tour that runs. */
export class BsTourRef {
  private readonly current = signal(-1);
  /** Which step people see, from 0. -1 before the first. */
  readonly step: Signal<number> = this.current.asReadonly();
  /** Ends with the tour, however that comes. */
  readonly closed: Promise<BsTourEnd>;

  private tell!: (end: BsTourEnd) => void;
  private isOver = false;
  /** Where it goes, while a step waits for its target. */
  private goal: number | null = 0;
  private isEscape = false;
  /** Changes with every move, so that one that still waits for its target can tell. */
  private run = 0;
  private hide = () => {};
  private returnFocusTo: Element | null | undefined;
  /** Over the page: it takes all presses, and leaves the target light. */
  private readonly shade: HTMLElement;
  private readonly spot: HTMLElement;
  private readonly stops: (() => void)[];

  /** @internal */
  constructor(
    private readonly document: Document,
    private readonly stack: BsOverlayStackService,
    private readonly steps: readonly BsTourStep[],
    private readonly find: (target: BsTourStep['target']) => HTMLElement | null,
    private readonly panel: ComponentRef<TourPanel>,
  ) {
    this.closed = new Promise((resolve) => (this.tell = resolve));
    this.shade = document.createElement('div');
    this.shade.className = 'bs-tour-shade';
    this.shade.popover = 'manual';
    this.shade.style.cssText =
      'position: fixed; inset: 0; width: auto; height: auto; max-width: none; max-height: none; margin: 0; border: 0; padding: 0; overflow: hidden; background: none';
    this.spot = this.shade.appendChild(document.createElement('div'));
    this.spot.style.cssText =
      'position: absolute; box-shadow: 0 0 0 200vmax rgb(0 0 0 / 50%); outline: 2px solid var(--bs-primary-base, Highlight)';
    this.stops = [
      ɵlisten(document, ['keydown'], (event) => this.onKeydown(event as KeyboardEvent), {
        capture: true,
      }),
      // Also while a step waits, when there is no panel.
      stack.add({ element: this.shade, dismiss: () => this.dismiss() }),
    ];
  }

  next(): void {
    const to = untracked(this.step) + 1;
    // A second press does not do again what brings the target onto the page.
    if (to !== this.goal) void this.go(to, 1);
  }

  back(): void {
    const to = untracked(this.step) - 1;
    if (to >= 0 && to !== this.goal) void this.go(to, -1);
  }

  /** Leaves the tour. */
  end(): void {
    this.finish(false);
  }

  /** @internal Shows a step, or the next one in this direction that has a target. */
  async go(index: number, direction: 1 | -1, isReady = false): Promise<void> {
    const run = ++this.run;
    const from = untracked(this.step);
    this.goal = index;
    for (let at = index; !this.isOver; at += direction) {
      if (at >= this.steps.length) return this.finish(from >= 0);
      if (at < 0) {
        // Nothing before it can be shown, so people stay where they are.
        this.goal = null;
        if (!this.panelElement.matches(':popover-open')) this.lose();
        return;
      }
      const target = await this.prepare(this.steps[at], run, isReady && at === index);
      if (run !== this.run || this.isOver) return;
      if (target) return this.show(at, target);
      if (isDevMode()) {
        console.warn(`BsTourService: step ${at + 1} is left out, because its target is not there.`);
      }
    }
  }

  private async prepare(
    step: BsTourStep,
    run: number,
    isReady: boolean,
  ): Promise<HTMLElement | null> {
    try {
      // An effect that starts a tour must not follow what is read here.
      if (!isReady) await untracked(() => step.before?.());
    } catch (error) {
      console.error(error);
      return null;
    }
    const end = Date.now() + PATIENCE;
    while (run === this.run && !this.isOver) {
      const target = untracked(() => this.find(step.target));
      if (target && !this.isBlocked(target)) return target;
      if (!target && Date.now() > end) break;
      await new Promise((resolve) => setTimeout(resolve, 16));
    }
    return null;
  }

  /** Whether a modal dialog keeps it from being used. The step comes once that is gone. */
  private isBlocked(target: Element): boolean {
    const top = untracked(this.stack.topModal);
    // One that fades out still blocks the page, and gives focus back once it is closed.
    return (!!top && !top.contains(target)) || !!this.document.querySelector('dialog.hiding:modal');
  }

  /** Its target went away, such as with a page. Maybe it comes back. */
  private lose(): void {
    this.hide();
    // Unless it is on its way to another step, which is why the target went.
    if (this.goal === null) void this.go(untracked(this.step), 1, true);
  }

  /** By Escape, or because a dialog closes that it lies in. */
  private dismiss(): void {
    if (this.isEscape) this.end();
    else this.lose();
  }

  private get panelElement(): HTMLElement {
    return this.panel.location.nativeElement;
  }

  private show(index: number, target: HTMLElement): void {
    const { document, shade, spot, panelElement: panel } = this;
    this.goal = null;
    this.hide();
    if (this.returnFocusTo === undefined) this.returnFocusTo = document.activeElement;
    this.current.set(index);
    this.panel.changeDetectorRef.detectChanges();

    // Whatever is outside of a modal dialog cannot be used.
    (target.closest('dialog:modal') ?? document.body).append(shade, panel);
    const { top, bottom, height } = target.getBoundingClientRect();
    if (top < 0 || bottom > innerHeight) {
      const block = height > innerHeight / 2 ? 'start' : 'center';
      target.scrollIntoView({ block, behavior: 'instant' });
    }
    // Also out of a part of the page that scrolls by itself. Does nothing for what is in view.
    target.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'instant',
    });
    shade.showPopover();
    panel.showPopover();
    spot.style.borderRadius = getComputedStyle(target).borderRadius;

    const leaveStack = this.stack.add({
      element: panel,
      dismiss: () => this.dismiss(),
    });
    let frame = 0;
    let stopPlacing = () => {};
    let last = '';
    // The page may still load above the target, and nothing tells that.
    const follow = () => {
      frame = requestAnimationFrame(follow);
      if (!isDrawn(target)) return this.lose();
      const { x, y, width, height } = target.getBoundingClientRect();
      const now = [x, y, width, height].join();
      if (now === last) return;
      last = now;
      stopPlacing();
      panel.style.overflow = '';
      stopPlacing = ɵtrackPosition(
        target,
        panel,
        () => this.steps[index].placement ?? 'bottom',
        (position) => this.onPlaced(target, position),
        8 + MARGIN,
      );
    };
    this.hide = () => {
      this.hide = () => {};
      cancelAnimationFrame(frame);
      stopPlacing();
      leaveStack();
      if (panel.isConnected) panel.hidePopover();
      if (shade.isConnected) shade.hidePopover();
    };
    follow();
    panel.querySelector<HTMLElement>('.next')!.focus({ preventScroll: true });
  }

  private onPlaced(target: HTMLElement, position: ɵPosition): void {
    const { spot, panelElement: panel } = this;
    const { x, y, width, height } = target.getBoundingClientRect();
    Object.assign(spot.style, {
      left: `${x - MARGIN}px`,
      top: `${y - MARGIN}px`,
      width: `${width + 2 * MARGIN}px`,
      height: `${height + 2 * MARGIN}px`,
    });
    const arrow = panel.querySelector<HTMLElement>('.popover-arrow')!;
    // There is no room beside a target as large as the window, so it lies over the target.
    const isOver = !!panel.style.maxBlockSize;
    arrow.style.display = isOver ? 'none' : '';
    if (!isOver) return ɵpointArrow(panel, arrow, position);
    panel.style.maxBlockSize = `calc(100dvh - ${2 * PADDING}px)`;
    const free = this.document.documentElement.clientHeight - panel.offsetHeight - PADDING;
    panel.style.top = `${position.side === 'top' ? PADDING : Math.max(PADDING, free)}px`;
  }

  /** Tab stays in the panel, as in a modal dialog. */
  private onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.isEscape = true;
      setTimeout(() => (this.isEscape = false));
    }
    if (event.key !== 'Tab') return;
    const panel = this.panelElement;
    const modal = (event.target as Element).closest('dialog:modal');
    // While it waits, or below a dialog that opened later, there is nothing to stay in.
    if (!isDrawn(panel) || (modal && !modal.contains(panel))) return;
    event.preventDefault();
    const stops = [...panel.querySelectorAll<HTMLButtonElement>(STOPS)].filter(
      (stop) => isDrawn(stop) && !stop.disabled,
    );
    const at = stops.indexOf(this.document.activeElement as HTMLButtonElement);
    const to = event.shiftKey ? (at < 0 ? -1 : at - 1) : at + 1;
    stops.at(to % stops.length)!.focus();
  }

  private finish(completed: boolean): void {
    if (this.isOver) return;
    this.isOver = true;
    const panel = this.panelElement;
    const { activeElement, body } = this.document;
    const hadFocus = activeElement === body || panel.contains(activeElement);
    this.hide();
    this.stops.forEach((stop) => stop());
    this.shade.remove();
    this.panel.destroy();
    if (hadFocus)
      (this.returnFocusTo as HTMLElement | null)?.focus({
        preventScroll: true,
      });
    this.tell({ completed, step: untracked(this.step) });
  }
}

/** What it looks in may not be there yet either. */
function query(target: () => Element | null | undefined) {
  try {
    return target();
  } catch {
    return null;
  }
}

const isDrawn = (element: Element) => element.getClientRects().length > 0;

/** Shows people around: one part of the page after the other, with a text beside it. */
@Service()
export class BsTourService {
  private readonly browser = inject(ɵBsBrowser);
  private readonly app = inject(ApplicationRef);
  private readonly environmentInjector = inject(EnvironmentInjector);
  private readonly stack = inject(BsOverlayStackService);
  private readonly storage = inject(BsStorageService);
  private readonly labels: BsTourLabels = {
    next: 'Next',
    back: 'Back',
    skip: 'Skip',
    done: 'Done',
    progress: (step, count) => `${step} of ${count}`,
    ...ɵinjectBsConfig().tour?.labels,
  };
  private readonly anchors = new Map<string, HTMLElement[]>();
  private running: BsTourRef | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.running?.end());
  }

  /**
   * Starts a tour, and ends one that runs. Gives `null` where there is nothing to show: on a server,
   * without steps, or with `once` for those who have seen it.
   */
  start(steps: readonly BsTourStep[], options: BsTourOptions = {}): BsTourRef | null {
    // In an effect, the tour would start again with everything that it reads.
    return untracked(() => this.open(steps, options));
  }

  private open(steps: readonly BsTourStep[], { id, once }: BsTourOptions): BsTourRef | null {
    if (!this.browser.window || !steps.length || (once && id && this.hasSeen(id))) return null;
    this.running?.end();
    const panel = createComponent(TourPanel, {
      environmentInjector: this.environmentInjector,
    });
    const ref = new BsTourRef(
      this.browser.document,
      this.stack,
      steps,
      (target) => this.find(target),
      panel,
    );
    panel.setInput('ref', ref);
    panel.setInput('steps', steps);
    panel.setInput('labels', this.labels);
    this.app.attachView(panel.hostView);
    this.running = ref;
    void ref.closed.then(({ step }) => {
      if (this.running === ref) this.running = null;
      if (id && step >= 0) this.storage.set(`tour:${id}`, true);
    });
    // A menu that starts it closes first, and gives focus back to its button.
    afterNextRender({ read: () => void ref.go(0, 1) }, { injector: this.environmentInjector });
    return ref;
  }

  /** Whether people have seen it in this browser, to the end or not. */
  hasSeen(id: string): boolean {
    return this.storage.get(`tour:${id}`, false);
  }

  /** Shows it again, even with `once`. */
  forget(id: string): void {
    this.storage.remove(`tour:${id}`);
  }

  /** @internal */
  addAnchor(name: string, element: HTMLElement): () => void {
    this.anchors.set(name, [...(this.anchors.get(name) ?? []), element]);
    return () => {
      const others = this.anchors.get(name)!.filter((other) => other !== element);
      if (others.length) this.anchors.set(name, others);
      else this.anchors.delete(name);
    };
  }

  private find(target: BsTourStep['target']): HTMLElement | null {
    const all = typeof target === 'string' ? (this.anchors.get(target) ?? []) : [query(target)];
    // An element of a drawing is placed like any other.
    return (all.find((element) => element && isDrawn(element)) as HTMLElement | undefined) ?? null;
  }
}

/** Gives an element a name that the steps of a tour can use. */
@Directive({ selector: '[bsTourAnchor]' })
export class BsTourAnchor {
  readonly bsTourAnchor = input.required<string>();

  constructor() {
    const tour = inject(BsTourService);
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    effect((onCleanup) => onCleanup(tour.addAnchor(this.bsTourAnchor(), element)));
  }
}
