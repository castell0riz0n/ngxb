import {
  afterEveryRender,
  afterRenderEffect,
  booleanAttribute,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  forwardRef,
  inject,
  input,
  Renderer2,
  signal,
} from '@angular/core';
import { NG_VALUE_ACCESSOR, RangeValueAccessor } from '@angular/forms';

const isSame = (a: string[], b: string[]) =>
  a.length === b.length && a.every((part, index) => part === b[index]);

/** Where a value stands on the track, from 0 to 1. */
function ratio(value: string, min: string, max: string): number {
  const [from, to] = [Number(min), Number(max || 100)];
  return to > from ? Math.min(1, Math.max(0, (Number(value) - from) / (to - from))) : 0;
}

/**
 * Fills the track of a range up to its thumb, and can show the value above it. Draws a mark for
 * each option of its `list`. Goes on an `input` in an element with the class `form-range`.
 */
@Directive({
  selector: 'input[type=range][bsRange]',
  // Angular's own accessor, which also draws whatever a form writes.
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsRange), multi: true }],
  host: {
    class: 'form-range-input',
    '(input)': 'read()',
    '(change)': 'read()',
    '(keydown)': 'onKeydown($event)',
    '(document:reset)': 'onReset($event)',
  },
})
export class BsRange extends RangeValueAccessor {
  /** Shows the value above the thumb. */
  readonly bubble = input(false, { transform: booleanAttribute });
  /** Writes the value for the bubble and for screen readers. */
  readonly formatter = input<(value: number) => string>();

  private readonly input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private bubbleElement: HTMLElement | null = null;
  private isInForm = false;
  /** Its value and limits, as last seen. */
  private readonly state = signal(['0', '', ''], { equal: isSame });
  /** The value and the text of each option of its list, in turns. */
  private readonly options = signal<string[]>([], { equal: isSame });

  constructor() {
    super(inject(Renderer2), inject(ElementRef));
    // The value and the limits can be bound in any way, and none of them tells about it.
    afterEveryRender({ earlyRead: () => this.read() });
    afterRenderEffect(() => this.draw());
    afterRenderEffect((onCleanup) => {
      const ticks = this.createTicks();
      if (!ticks) return;
      this.input.parentElement?.append(ticks);
      onCleanup(() => ticks.remove());
    });
    inject(DestroyRef).onDestroy(() => this.bubbleElement?.remove());
  }

  override writeValue(value: unknown): void {
    super.writeValue(value);
    this.read();
  }

  override registerOnChange(fn: (value: number | null) => void): void {
    super.registerOnChange(fn);
    this.isInForm = true;
  }

  /** Safari goes the wrong way where the text runs from right to left. */
  protected onKeydown(event: KeyboardEvent): void {
    const { input } = this;
    const { key, ctrlKey, altKey, metaKey, shiftKey } = event;
    if (key !== 'ArrowLeft' && key !== 'ArrowRight') return;
    if (ctrlKey || altKey || metaKey || shiftKey || input.step === 'any') return;
    if (!input.matches(':dir(rtl)')) return;
    event.preventDefault();
    const { value } = input;
    if (key === 'ArrowLeft') input.stepUp();
    else input.stepDown();
    if (input.value === value) return;
    for (const type of ['input', 'change']) input.dispatchEvent(new Event(type, { bubbles: true }));
  }

  protected onReset({ target }: Event): void {
    if (target !== this.input.form) return;
    // The browser changes the input after this event, whatever a form of Angular has written.
    const { value } = this.input;
    setTimeout(() => {
      if (this.isInForm) this.input.value = value;
      this.read();
    });
  }

  protected read(): void {
    const { value, min, max, list } = this.input;
    this.state.set([value, min, max]);
    this.options.set([...(list?.options ?? [])].flatMap((option) => [option.value, option.label]));
  }

  private draw(): void {
    const [value, min, max] = this.state();
    const fill = ratio(value, min, max);
    this.input.parentElement?.style.setProperty('--bs-range-fill', `${fill}`);

    const format = this.formatter();
    const text = format ? format(Number(value)) : value;
    if (format) this.input.setAttribute('aria-valuetext', text);
    else this.input.removeAttribute('aria-valuetext');

    if (!this.bubble()) {
      this.bubbleElement?.remove();
      this.bubbleElement = null;
      return;
    }
    this.bubbleElement ??= this.createBubble();
    this.bubbleElement.lastElementChild!.textContent = text;
  }

  private createTicks(): HTMLElement | null {
    const [, min, max] = this.state();
    const options = this.options();
    const ticks = options
      .flatMap((value, index) =>
        // Not a number: no place to put it.
        index % 2 || !value || isNaN(+value)
          ? []
          : { at: ratio(value, min, max), label: options[index + 1] },
      )
      .sort((a, b) => a.at - b.at);
    if (!ticks.length) return null;
    const container = this.create('form-range-ticks');
    // For those who see them. The values are the ones of the input.
    container.ariaHidden = 'true';
    // Each stands on the line between two columns.
    container.style.gridTemplateColumns = [...ticks, { at: 1 }]
      .map(({ at }, index) => `${at - (ticks[index - 1]?.at ?? 0)}fr`)
      .join(' ');
    for (const [index, { label }] of ticks.entries()) {
      const tick = this.create('form-range-tick');
      tick.style.gridColumnStart = `${index + 2}`;
      if (label) {
        const text = this.create('form-range-tick-label');
        text.textContent = label;
        tick.append(text);
      }
      container.append(tick);
    }
    return container;
  }

  private create(className: string): HTMLElement {
    const element = this.document.createElement('div');
    element.className = className;
    return element;
  }

  /** Looks like a tooltip. */
  private createBubble(): HTMLElement {
    const bubble = this.create('form-range-bubble tooltip bs-tooltip-top show');
    bubble.ariaHidden = 'true';
    bubble.append(this.create('tooltip-arrow'), this.create('tooltip-inner'));
    this.input.after(bubble);
    return bubble;
  }
}
