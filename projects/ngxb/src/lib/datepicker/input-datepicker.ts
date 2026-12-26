import { isPlatformBrowser } from '@angular/common';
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
  PLATFORM_ID,
  signal,
  untracked,
  ViewContainerRef,
} from '@angular/core';
import {
  BsOverlayStackService,
  BsPlacement,
  BsSheetOnMobile,
  ɵinjectSheetMode,
  ɵopenPopup,
  ɵoptionalBoolean,
  ɵsheetAttribute,
  ɵtransitionsEnd,
} from '@whiteink/ngxb';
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
    // The sheet would share a small window with the keyboard.
    '[attr.inputmode]': 'isSheet() ? "none" : null',
    '[attr.aria-haspopup]': 'opensOnFocus() ? "dialog" : null',
    '[attr.aria-controls]': 'opensOnFocus() ? popupId() : null',
    '(input)': 'onInput()',
    '(blur)': 'tidyText()',
    '(focus)': 'onFocus()',
    '(click)': 'onClick()',
    '(focusout)': 'onFocusOut($event)',
    '(document:reset)': 'onReset($event)',
  },
})
export class BsInputDatepicker<V, D> extends BsDatepickerBase<V, D> {
  /** A button that opens and closes the popup. Its ARIA attributes are set here. */
  readonly toggleElement = input<HTMLElement>();
  readonly placement = input<BsPlacement>();
  /** For the calendar that opens. */
  readonly panelClass = input<string>();
  /** Whether it opens as a sheet at the bottom of a small window. */
  readonly sheetOnMobile = input<BsSheetOnMobile, unknown>('auto', { transform: ɵsheetAttribute });
  readonly showOnFocus = input(undefined, { transform: ɵoptionalBoolean });
  /** Pattern for the text, such as `YYYY/MM/DD`. */
  readonly format = input<string>();
  readonly readonly = input(false, { transform: booleanAttribute });

  private readonly input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly container = inject(ViewContainerRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly parser = inject(BsDateParserFormatter);
  private readonly stack = inject(BsOverlayStackService);

  protected readonly isSheet = ɵinjectSheetMode(this.sheetOnMobile);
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
  // Untracked, or an effect that opens it would do so again when someone closes it.
  open(): void {
    untracked(() => this.show({ returnFocusTo: this.input, moveFocus: true }));
  }

  /** Closes the popup and returns focus to where it was opened from. */
  close(): void {
    untracked(() => this.hide(true));
  }

  /** For code. A button needs `toggleElement`: pressing any other one closes the popup first. */
  toggle(): void {
    if (untracked(this.isOpen)) this.close();
    else this.open();
  }

  override navigateTo(value: D): void {
    super.navigateTo(value);
    this.keepsView = !untracked(this.isOpen);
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

  protected override isInUse(): boolean {
    return this.isOpen();
  }

  protected onReset({ target }: Event): void {
    if (target !== this.input.form) return;
    // The browser empties the input after this event, whatever the value is.
    setTimeout(() => {
      if (!this.isInForm) this.clear();
      this.input.value = this.text();
    });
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

  private show(options: { returnFocusTo: HTMLElement; moveFocus: boolean }): void {
    // On a server there is nowhere to place it. The app in the browser opens it again.
    if (!this.isBrowser || this.isOpen() || this.isDisabled() || this.readonly()) return;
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
    element.classList.add(
      'input-group-ignore',
      ...(this.panelClass() ?? this.config.panelClass ?? '').split(/\s+/).filter(Boolean),
    );
    // Inside a label it would be a part of the name of the input, and its clicks would go there.
    this.input.closest('label')?.after(element);

    const stops = [
      this.watchWidth(),
      listen(element, 'focusin', () => (this.hasFocus = true)),
      listen(element, 'focusout', (event) => this.onFocusOut(event)),
    ];
    ref.changeDetectorRef.detectChanges();
    const isSheet = this.isSheet();
    stops.push(
      ɵopenPopup({
        // Around an adorned input, the wrapper has the border.
        anchor: this.input.closest<HTMLElement>('.form-adorn') ?? this.input,
        element,
        stack: this.stack,
        isSheet,
        placement: () => this.placement() ?? this.config.placement ?? 'bottom-start',
        onPlaced: ({ side }) => element.setAttribute('data-vc-position', side),
        onEscape: () => this.close(),
        onPressOutside: ({ target }) => {
          if (this.owns(target as Node)) return;
          // The press does nothing else, so focus has to go back.
          if (isSheet) return this.close();
          // Closing removes the focused day, and browsers do not report that as losing focus.
          if (element.contains(this.document.activeElement)) this.leave();
          else this.hide(false);
        },
      }),
    );

    this.popup.set({
      id: element.id,
      ref,
      element,
      returnFocusTo: options.returnFocusTo,
      stop: () => stops.forEach((stop) => stop()),
    });
    if (options.moveFocus || isSheet) ref.instance.focusTabStop();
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
    ɵtransitionsEnd(element).then(() => {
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
  target: HTMLElement,
  type: K,
  listener: (event: HTMLElementEventMap[K]) => void,
): () => void {
  target.addEventListener(type, listener as EventListener);
  return () => target.removeEventListener(type, listener as EventListener);
}
