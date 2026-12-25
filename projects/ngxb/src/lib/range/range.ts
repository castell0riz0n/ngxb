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

/**
 * Fills the track of a range up to its thumb, and can show the value above it. Goes on an
 * `input` in an element with the class `form-range`.
 */
@Directive({
  selector: 'input[type=range][bsRange]',
  // Angular's own accessor, which also draws whatever a form writes.
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsRange), multi: true }],
  host: {
    class: 'form-range-input',
    '(input)': 'read()',
    '(change)': 'read()',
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
  /** Its value and limits, as last seen. */
  private readonly state = signal(['0', '', ''], {
    equal: (a, b) => a.every((part, index) => part === b[index]),
  });

  constructor() {
    super(inject(Renderer2), inject(ElementRef));
    // The value and the limits can be bound in any way, and none of them tells about it.
    afterEveryRender({ earlyRead: () => this.read() });
    afterRenderEffect(() => this.draw());
    inject(DestroyRef).onDestroy(() => this.bubbleElement?.remove());
  }

  override writeValue(value: unknown): void {
    super.writeValue(value);
    this.read();
  }

  protected onReset({ target }: Event): void {
    // The browser changes the input after this event.
    if (target === this.input.form) setTimeout(() => this.read());
  }

  protected read(): void {
    const { value, min, max } = this.input;
    this.state.set([value, min, max]);
  }

  private draw(): void {
    const [value, min, max] = this.state();
    const [from, to] = [Number(min), Number(max || 100)];
    const fill = to > from ? (Number(value) - from) / (to - from) : 0;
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

  /** Looks like a tooltip. */
  private createBubble(): HTMLElement {
    const create = (className: string) => {
      const element = this.document.createElement('div');
      element.className = className;
      return element;
    };
    const bubble = create('form-range-bubble tooltip bs-tooltip-top show');
    bubble.ariaHidden = 'true';
    bubble.append(create('tooltip-arrow'), create('tooltip-inner'));
    this.input.after(bubble);
    return bubble;
  }
}
