import {
  booleanAttribute,
  ComponentRef,
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  signal,
  untracked,
  ViewContainerRef,
} from '@angular/core';
import { BsPlacement, ɵtrackPosition } from '@whiteink/ngxb';
import { CalendarView } from './calendar-view';
import { BsDatepickerBase, provideDatepicker } from './datepicker-base';
import { BsDateParserFormatter } from './parser-formatter';

interface OpenPopup {
  id: string;
  ref: ComponentRef<CalendarView>;
  element: HTMLElement;
  /** What gets focus when the popup closes. */
  returnFocusTo: HTMLElement;
  /** Stops everything that runs only while the popup is open. */
  stop: () => void;
}

const optionalBoolean = (value: unknown) => (value == null ? undefined : booleanAttribute(value));

let lastId = 0;

/** Adds typed dates and a popup calendar to a text input. */
@Directive({
  selector: 'input[bsDatepicker]',
  exportAs: 'bsDatepicker',
  providers: [provideDatepicker(() => BsInputDatepicker)],
  host: {
    autocomplete: 'off',
    '[style.font-variant-numeric]': '"tabular-nums"',
    '[value]': 'text()',
    '[disabled]': 'isDisabled()',
    '[readOnly]': 'readonly() || mode() !== "single"',
    '[attr.aria-haspopup]': 'opensOnFocus() ? "dialog" : null',
    '[attr.aria-controls]': 'opensOnFocus() ? popupId() : null',
    '(input)': 'onInput()',
    '(blur)': 'tidyText()',
    '(focus)': 'onFocus()',
    '(click)': 'onClick()',
    '(focusout)': 'onFocusOut($event)',
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class BsInputDatepicker<V, D> extends BsDatepickerBase<V, D> {
  /** A button that opens and closes the popup. Its ARIA attributes are set here. */
  readonly toggleElement = input<HTMLElement>();
  readonly placement = input<BsPlacement>();
  readonly showOnFocus = input(undefined, { transform: optionalBoolean });
  /** Pattern for the text, such as `YYYY/MM/DD`. */
  readonly format = input<string>();
  readonly readonly = input(false, { transform: booleanAttribute });

  private readonly input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly container = inject(ViewContainerRef);
  private readonly parser = inject(BsDateParserFormatter);

  private readonly popup = signal<OpenPopup | null>(null);
  private closing: ComponentRef<CalendarView> | null = null;
  /** Whether focus is in the input, the popup or the linked button. */
  private hasFocus = false;
  /** Whether `navigateTo()` chose the month to open on. */
  private keepsView = false;

  readonly isOpen = computed(() => this.popup() !== null);
  protected readonly popupId = computed(() => this.popup()?.id ?? null);
  protected readonly opensOnFocus = computed(
    () => this.showOnFocus() ?? this.config.showOnFocus ?? true,
  );

  private readonly pattern = computed(() => this.format() ?? this.config.format ?? 'YYYY/MM/DD');
  private readonly formatted = computed(() => {
    const ctx = this.i18nContext();
    const texts = this.days().map((day) =>
      this.parser.format(ctx.calendar.fromJulianDay(day), this.pattern(), ctx),
    );
    if (this.mode() !== 'multiple') return texts.join(' – ');
    return new Intl.ListFormat(ctx.locale, { type: 'unit', style: 'short' }).format(texts);
  });
  /** Text as the user typed it, until it is tidied or replaced. */
  private readonly typed = linkedSignal<unknown, string | null>({
    source: () => [this.value(), this.i18nContext(), this.pattern()],
    computation: (_, previous) =>
      untracked(this.invalidText) === null ? null : (previous?.value ?? null),
  });
  protected readonly text = computed(() => this.typed() ?? this.formatted());

  constructor() {
    super();
    effect((onCleanup) => {
      const button = this.toggleElement();
      if (button) onCleanup(this.linkButton(button));
    });
    effect(() => {
      const button = this.toggleElement();
      const popup = this.popup();
      button?.setAttribute('aria-expanded', String(popup !== null));
      if (popup) button?.setAttribute('aria-controls', popup.id);
      else button?.removeAttribute('aria-controls');
    });
    effect(() => {
      if (this.isOpen() && (this.isDisabled() || this.readonly())) untracked(() => this.close());
    });
    inject(DestroyRef).onDestroy(() => {
      this.popup()?.stop();
      this.popup()?.ref.destroy();
      this.closing?.destroy();
    });
  }

  /** Opens the popup and moves focus into it. */
  open(): void {
    this.show({ returnFocusTo: this.input, moveFocus: true });
  }

  /** Closes the popup and returns focus to where it was opened from. */
  close(): void {
    this.hide(true);
  }

  /** For code. A button needs `toggleElement`: pressing any other one closes the popup first. */
  toggle(): void {
    if (this.isOpen()) this.close();
    else this.open();
  }

  override navigateTo(value: D): void {
    super.navigateTo(value);
    this.keepsView = !this.isOpen();
  }

  override writeValue(value: V): void {
    super.writeValue(value);
    this.typed.set(null);
  }

  protected override write(days: readonly number[], invalidText: string | null = null): void {
    super.write(days, invalidText);
    this.typed.set(null);
  }

  protected override onComplete(): void {
    this.close();
  }

  protected onInput(): void {
    const text = this.input.value;
    const ctx = this.i18nContext();
    const date = this.parser.parse(text, this.pattern(), ctx);
    const jdn = date && ctx.calendar.toJulianDay(date);
    if (jdn !== null && this.canStore(jdn)) this.write([jdn]);
    else this.write([], text.trim() ? text : null);
    this.typed.set(text);
  }

  protected tidyText(): void {
    if (this.invalidText() === null) this.typed.set(null);
  }

  protected onFocus(): void {
    const isNew = !this.hasFocus;
    this.hasFocus = true;
    if (isNew) this.onClick();
  }

  protected onClick(): void {
    if (this.opensOnFocus()) this.show({ returnFocusTo: this.input, moveFocus: false });
  }

  protected onFocusOut({ relatedTarget }: FocusEvent): void {
    // Switching to another window also takes focus away, but the page still remembers it.
    const target = (relatedTarget as Node | null) ?? this.document.activeElement;
    if (!this.owns(target)) this.leave();
  }

  protected onEscape(event: Event): void {
    if (!this.isOpen()) return;
    // A surrounding dialog should stay open.
    event.preventDefault();
    event.stopPropagation();
    this.close();
  }

  private show(options: { returnFocusTo: HTMLElement; moveFocus: boolean }): void {
    if (this.isOpen() || this.isDisabled() || this.readonly()) return;
    this.closing?.destroy();
    this.closing = null;
    const view = this.visibleDay();
    this.resetView();
    if (this.keepsView) this.visibleDay.set(view);
    this.keepsView = false;

    const ref = this.container.createComponent(CalendarView, { injector: this.injector });
    const element: HTMLElement = ref.location.nativeElement;
    element.id = `bs-datepicker-${++lastId}`;
    element.popover = 'manual';
    element.role = 'dialog';
    element.ariaLabel = this.getName();
    // Wins over the label above, as it does on the input.
    const labelledBy = this.input.getAttribute('aria-labelledby');
    if (labelledBy) element.setAttribute('aria-labelledby', labelledBy);
    element.setAttribute('data-vc-input', '');
    // Bootstrap: an extra element in an input group must not change the corners beside it.
    element.classList.add('input-group-ignore');

    const stops = [
      this.watchWidth(),
      listen(element, 'focusin', () => (this.hasFocus = true)),
      listen(element, 'focusout', (event) => this.onFocusOut(event)),
      listen(element, 'keydown', (event) => {
        if (event.key === 'Escape') this.onEscape(event);
      }),
      listen(this.document, 'pointerdown', (event) => {
        if (this.owns(event.target as Node)) return;
        // Closing removes the focused day, and browsers do not report that as losing focus.
        if (element.contains(this.document.activeElement)) this.leave();
        else this.hide(false);
      }),
    ];
    ref.changeDetectorRef.detectChanges();
    element.showPopover();
    stops.push(
      ɵtrackPosition(
        // Around an adorned input, the wrapper has the border.
        this.input.closest<HTMLElement>('.form-adorn') ?? this.input,
        element,
        () => this.placement() ?? this.config.placement ?? 'bottom-start',
        ({ side }) => element.setAttribute('data-vc-position', side),
      ),
    );

    this.popup.set({
      id: element.id,
      ref,
      element,
      returnFocusTo: options.returnFocusTo,
      stop: () => stops.forEach((stop) => stop()),
    });
    if (options.moveFocus) ref.instance.focusTabStop();
  }

  private hide(returnFocus: boolean): void {
    const popup = this.popup();
    if (!popup) return;
    const { ref, element } = popup;
    this.cancelPending();
    this.popup.set(null);
    popup.stop();
    if (returnFocus) popup.returnFocusTo.focus();

    // Nothing in it may be used while it fades out.
    element.inert = true;
    element.setAttribute('data-vc-calendar-hidden', '');
    element.setAttribute('data-vc-calendar-closing', '');
    this.closing = ref;
    const animations = element.getAnimations().map((animation) => animation.finished);
    Promise.allSettled(animations).then(() => {
      if (this.closing !== ref) return;
      this.closing = null;
      ref.destroy();
    });
  }

  /** Focus has left the input, the popup and the button. */
  private leave(): void {
    this.hasFocus = false;
    this.hide(false);
    this.touch();
  }

  private linkButton(button: HTMLElement): () => void {
    button.setAttribute('aria-haspopup', 'dialog');
    const stops = [
      // Focus stays where it is until the click decides what happens to the popup.
      listen(button, 'mousedown', (event) => event.preventDefault()),
      listen(button, 'click', () => {
        if (this.isOpen()) this.close();
        else this.show({ returnFocusTo: button, moveFocus: true });
      }),
      listen(button, 'focusout', (event) => {
        if (this.hasFocus) this.onFocusOut(event);
      }),
      listen(button, 'keydown', (event) => {
        if (event.key === 'Escape') this.onEscape(event);
      }),
    ];
    return () => stops.forEach((stop) => stop());
  }

  /** Two months do not fit on a phone. */
  private watchWidth(): () => void {
    const query = window.matchMedia('(width < 576px)');
    const update = () => this.isNarrow.set(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }

  private owns(node: Node | null): boolean {
    return [this.input, this.toggleElement(), this.popup()?.element].some((element) =>
      element?.contains(node),
    );
  }

  /** The name of the popup: that of the input. */
  private getName(): string {
    return (
      this.input.labels?.[0]?.textContent?.trim() || this.input.ariaLabel || this.labels.calendar
    );
  }
}

function listen<K extends keyof HTMLElementEventMap>(
  target: HTMLElement | Document,
  type: K,
  listener: (event: HTMLElementEventMap[K]) => void,
): () => void {
  target.addEventListener(type, listener as EventListener);
  return () => target.removeEventListener(type, listener as EventListener);
}
