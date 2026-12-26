import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { ɵinjectBsConfig } from '@whiteink/ngxb';
import type { BsSpinnerOptions } from './spinner-service';

/** The name of the one that covers the page. */
export const GLOBAL = 'global';

/** What lies over the page, as a `<dialog>`, or over an element, as a `<div>`. */
@Component({
  selector: 'ng-component',
  imports: [NgTemplateOutlet],
  template: `
    @if (options().template; as template) {
      <ng-container [ngTemplateOutlet]="template" />
    } @else {
      <span
        [class]="'sign ' + size() + (variant() ? ' theme-' + variant() : '')"
        aria-hidden="true"
      >
        @switch (type()) {
          @case ('border') {
            <span class="spinner-border"></span>
          }
          @case ('grow') {
            <span class="spinner-grow"></span>
          }
          @default {
            <span [class]="type()"><i></i><i></i><i></i></span>
          }
        }
      </span>
    }
    <span role="status" dir="auto" [class.visually-hidden]="!ownText()">{{
      isReady() ? text() : ''
    }}</span>
  `,
  host: {
    '[attr.aria-label]': 'isDialog ? text() : null',
    '[style.--opacity.%]': 'opacity() * 100',
    '[style.backdrop-filter]': 'blur() ? "blur(2px)" : null',
  },
  styles: `
    :host {
      position: absolute;
      inset: 0;
      z-index: var(--bs-spinner-zindex, 5);
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      align-items: center;
      justify-content: center;
      padding: 0;
      overflow: hidden;
      color: var(--bs-fg-body);
      text-align: center;
      background: color-mix(in srgb, var(--bs-bg-body) var(--opacity), transparent);
      border: 0;
      border-radius: inherit;
      transition: opacity 0.15s;

      @starting-style {
        opacity: 0;
      }
    }
    :host(dialog) {
      position: fixed;
      inline-size: 100%;
      max-inline-size: none;
      block-size: 100%;
      max-block-size: none;
      margin: 0;
      outline: 0;
    }
    :host(.hiding) {
      opacity: 0;
    }
    :host(dialog)::backdrop {
      background: none;
    }
    .sign {
      display: flex;
      font-size: 2rem;
      color: var(--bs-theme-fg, currentcolor);
    }
    .sm {
      font-size: 1.25rem;
    }
    .lg {
      font-size: 3.5rem;
    }
    .dots,
    .bars {
      display: flex;
      gap: 0.15em;
      align-items: center;
      block-size: 1em;
    }
    i {
      inline-size: 0.25em;
      block-size: 0.25em;
      background: currentcolor;
      border-radius: 50%;
      animation: hop 1s ease-in-out infinite;
      forced-color-adjust: none;
    }
    .bars i {
      inline-size: 0.2em;
      block-size: 1em;
      border-radius: 0.1em;
      animation-name: stretch;
    }
    i:nth-child(2) {
      animation-delay: 0.15s;
    }
    i:nth-child(3) {
      animation-delay: 0.3s;
    }
    @keyframes hop {
      0%,
      60%,
      100% {
        transform: none;
      }
      30% {
        transform: translateY(-0.3em);
      }
    }
    @keyframes stretch {
      0%,
      60%,
      100% {
        transform: scaleY(0.4);
      }
      30% {
        transform: none;
      }
    }
    @keyframes fade {
      0%,
      60%,
      100% {
        opacity: 0.35;
      }
      30% {
        opacity: 1;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .dots i,
      .bars i {
        animation-name: fade;
        animation-duration: 2s;
      }
    }
    @media (forced-colors: active) {
      i {
        background: CanvasText;
      }
    }
  `,
})
export class SpinnerOverlay {
  readonly options = input.required<BsSpinnerOptions>();

  protected readonly isDialog =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'DIALOG';
  private readonly config = ɵinjectBsConfig().spinner ?? {};
  protected readonly type = computed(() => this.options().type ?? this.config.type ?? 'border');
  protected readonly size = computed(() => this.options().size ?? this.config.size ?? 'md');
  protected readonly variant = computed(() => this.options().variant ?? this.config.variant);
  protected readonly blur = computed(() => this.options().blur ?? this.config.blur);
  protected readonly opacity = computed(
    () => this.options().backdropOpacity ?? this.config.backdropOpacity ?? 0.85,
  );
  protected readonly ownText = computed(() => {
    const { text } = this.options();
    return typeof text === 'function' ? text() : text;
  });
  protected readonly text = computed(
    () => this.ownText() || (this.config.labels?.loading ?? 'Loading…'),
  );
  /** Screen readers only read what comes after the element. A dialog is read when it opens. */
  protected readonly isReady = signal(this.isDialog);

  constructor() {
    afterNextRender(() => this.isReady.set(true));
  }
}
