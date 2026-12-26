import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
} from '@angular/core';
import { ɵinjectBsConfig, ɵtrackDrag } from '@whiteink/ngxb';

export interface BsSplitterConfig {
  /** The name of the bar between the parts, for screen readers. */
  label?: string;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    splitter?: BsSplitterConfig;
  }
}

let lastId = 0;

/** Two parts side by side, or one above the other, with a bar between them to change their sizes. */
@Component({
  selector: 'bs-splitter',
  template: `
    <div class="part" [id]="id"><ng-content select="[bsSplitterStart]" /></div>
    <div
      class="bar"
      role="separator"
      tabindex="0"
      [attr.aria-label]="ariaLabel() ?? label"
      [attr.aria-orientation]="isStacked() ? 'horizontal' : 'vertical'"
      [attr.aria-controls]="id"
      [attr.aria-valuenow]="shown()"
      [attr.aria-valuemin]="min()"
      [attr.aria-valuemax]="max()"
      (pointerdown)="onPress($event)"
      (keydown)="onKeydown($event)"
    ></div>
    <div class="part"><ng-content /></div>
  `,
  host: {
    // It is for the bar.
    '[attr.aria-label]': 'null',
    '[class.stacked]': 'isStacked()',
    '[style.grid-template-columns]': 'isStacked() ? null : tracks()',
    '[style.grid-template-rows]': 'isStacked() ? tracks() : null',
  },
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
    }
    .part {
      min-inline-size: 0;
      min-block-size: 0;
      overflow: auto;
    }
    .bar {
      position: relative;
      display: grid;
      place-items: center;
      inline-size: var(--ngxb-splitter-size, 0.75rem);
      touch-action: none;
      cursor: col-resize;
    }
    /* Easier to hit than it looks. */
    .bar::before {
      position: absolute;
      inset-block: 0;
      inset-inline: min(0px, calc((var(--ngxb-splitter-size, 0.75rem) - 1.5rem) / 2));
      z-index: 1;
      content: '';
    }
    .bar::after {
      inline-size: 0.25rem;
      block-size: 2.5rem;
      max-block-size: 100%;
      content: '';
      background: var(--ngxb-splitter-color, var(--bs-border-color));
      border-radius: 1rem;
      transition: background-color 0.15s;
    }
    .bar:is(:hover, :active)::after {
      background: var(--ngxb-splitter-active-color, var(--bs-primary-base));
    }
    .bar:focus-visible {
      outline: var(--bs-focus-ring);
      outline-offset: var(--bs-focus-ring-offset);
    }
    /* Not the bar of another one inside. */
    :host(.stacked) {
      > .bar {
        inline-size: auto;
        block-size: var(--ngxb-splitter-size, 0.75rem);
        cursor: row-resize;
      }
      > .bar::before {
        inset-block: min(0px, calc((var(--ngxb-splitter-size, 0.75rem) - 1.5rem) / 2));
        inset-inline: 0;
      }
      > .bar::after {
        inline-size: 2.5rem;
        block-size: 0.25rem;
      }
    }
    @media (forced-colors: active) {
      .bar::after {
        background: ButtonText;
      }
      .bar:is(:hover, :active)::after {
        background: Highlight;
      }
    }
  `,
})
export class BsSplitter {
  /** `'vertical'` puts one part above the other, and needs a height. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** How much of the room the first part has, in percent. */
  readonly size = model(50);
  readonly min = input(10, { transform: numberAttribute });
  readonly max = input(90, { transform: numberAttribute });
  /** How far an arrow key moves the bar, in percent. */
  readonly step = input(5, { transform: numberAttribute });
  /** The name of the bar. Say what it makes larger, such as `Width of the list`. */
  readonly ariaLabel = input<string>(undefined, { alias: 'aria-label' });

  protected readonly label = ɵinjectBsConfig().splitter?.label ?? 'Sizes of the two parts';
  protected readonly id = `bs-splitter-${++lastId}`;
  protected readonly isStacked = computed(() => this.orientation() === 'vertical');
  private readonly now = computed(() => this.fit(this.size()));
  protected readonly shown = computed(() => Math.round(this.now()));
  protected readonly tracks = computed(
    () => `minmax(0, ${this.now()}fr) auto minmax(0, ${100 - this.now()}fr)`,
  );

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private stopDrag = () => {};

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopDrag());
  }

  private fit(size: number): number {
    return Math.min(this.max(), Math.max(this.min(), size));
  }

  private isRtl(): boolean {
    return getComputedStyle(this.element).direction === 'rtl';
  }

  protected onPress(down: PointerEvent): void {
    if (down.button) return;
    const { element } = this;
    const bar = down.currentTarget as HTMLElement;
    const before = this.now();
    const isStacked = this.isStacked();
    const room = isStacked
      ? element.clientHeight - bar.offsetHeight
      : element.clientWidth - bar.offsetWidth;
    const sign = !isStacked && this.isRtl() ? -1 : 1;
    this.stopDrag = ɵtrackDrag(down, {
      onMove: ({ clientX, clientY }) => {
        const way = isStacked ? clientY - down.clientY : (clientX - down.clientX) * sign;
        if (room > 0) this.size.set(this.fit(before + (way / room) * 100));
      },
      onEnd: (isDone) => {
        if (!isDone) this.size.set(before);
      },
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    const isStacked = this.isStacked();
    const forward = isStacked ? 'ArrowDown' : this.isRtl() ? 'ArrowLeft' : 'ArrowRight';
    const back = isStacked ? 'ArrowUp' : this.isRtl() ? 'ArrowRight' : 'ArrowLeft';
    const next = {
      [forward]: this.now() + this.step(),
      [back]: this.now() - this.step(),
      Home: this.min(),
      End: this.max(),
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    this.size.set(this.fit(next));
  }
}
