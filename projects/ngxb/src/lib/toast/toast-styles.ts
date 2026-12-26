import {
  Component,
  createComponent,
  EnvironmentInjector,
  inject,
  Service,
  ViewEncapsulation,
} from '@angular/core';

/**
 * What Bootstrap's toasts lack. Its rules are in a layer, so these win, and `:where` lets the rules
 * of an app win over them. `.bs-toasts` is a corner of the window that the service fills.
 */
@Component({
  selector: 'bs-toast-styles',
  template: '',
  encapsulation: ViewEncapsulation.None,
  styles: `
    :where(.bs-toasts) {
      --bs-toast-spacing: 0.75rem;
      position: fixed;
      inset-block: auto 0;
      max-block-size: 100%;
      padding: 1rem;
      margin: 0;
      overflow: hidden auto;
      /* It would come and go with everything that slides. */
      scrollbar-width: none;
      background: none;
      border: 0;
    }
    :where(.bs-toasts:popover-open) {
      display: flex;
      flex-direction: column;
      gap: var(--bs-toast-spacing);
    }
    .bs-toasts-top {
      inset-block: 0 auto;
    }
    .bs-toasts-start {
      inset-inline: 0 auto;
    }
    .bs-toasts-end {
      inset-inline: auto 0;
    }
    .bs-toasts-center {
      inset-inline: 0;
      margin-inline: auto;
    }
    .bs-toasts-start {
      --_ngxb-toast-from: calc(-100% - 1rem) 0;
    }
    .bs-toasts-end {
      --_ngxb-toast-from: calc(100% + 1rem) 0;
    }
    .bs-toasts-start:dir(rtl) {
      --_ngxb-toast-from: calc(100% + 1rem) 0;
    }
    .bs-toasts-end:dir(rtl) {
      --_ngxb-toast-from: calc(-100% - 1rem) 0;
    }
    .bs-toasts-center {
      --_ngxb-toast-from: 0 calc(100% + 1rem);
    }
    .bs-toasts-top.bs-toasts-center {
      --_ngxb-toast-from: 0 calc(-100% - 1rem);
    }

    /* Room is what it takes from the others, and away is the margin that gives it back to them. */
    :where(.toast) {
      --bs-toast-transition-duration: 0.3s;
      --bs-toast-transition-timing: cubic-bezier(0.2, 0, 0, 1);
      --bs-toast-box-shadow: var(--bs-box-shadow-lg);
      --_ngxb-toast-room: calc(-1 * (var(--_ngxb-toast-height, 0px) + var(--_ngxb-toast-gap, 0px)));
      --_ngxb-toast-away: var(--_ngxb-toast-room);
    }
    :where(.bs-toasts > .toast) {
      --bs-toast-spacing: inherit;
      --_ngxb-toast-gap: var(--bs-toast-spacing);
      flex: none;
      margin-block-end: 0;
      /* The newest in front, also of those that are drawn smaller. */
      z-index: 0;
    }

    /* A pile shows the edges of the ones behind the newest. */
    :where(.bs-toasts-stack:hover) {
      pointer-events: auto;
    }
    :where(.bs-toasts-stack:not(:hover, :focus-within)) {
      & > :where(.toast:nth-last-child(2)) {
        scale: 0.97;
      }
      & > :where(.toast:nth-last-child(n + 3)) {
        scale: 0.94;
      }
    }
    :where(.bs-toasts-stack.bs-toasts-top:not(:hover, :focus-within) > .toast:not(:last-child)) {
      margin-block-end: calc(var(--_ngxb-toast-room) + 0.5rem);
    }
    :where(.bs-toasts-stack:not(.bs-toasts-top, :hover, :focus-within) > .toast:not(:first-child)) {
      --_ngxb-toast-away: -0.5rem;
      margin-block-start: calc(var(--_ngxb-toast-room) + 0.5rem);
    }

    .toast:not(.toast-instant) {
      transition:
        opacity 0.15s linear,
        display 0.15s allow-discrete;
    }
    @media (prefers-reduced-motion: no-preference) {
      .toast:not(.toast-instant) {
        transition: var(--bs-toast-transition-duration) var(--bs-toast-transition-timing);
        transition-behavior: allow-discrete;
        transition-property:
          opacity, translate, scale, margin-block-start, margin-block-end, display;
      }
      .toast.show:not(.toast-instant, .bs-toast-shown) {
        transition-property: opacity, display;
        animation: bs-toast-in var(--bs-toast-transition-duration) var(--bs-toast-transition-timing);
      }
      .toast:not(.toast-instant, .show) {
        margin-block-end: var(--_ngxb-toast-away);
        translate: var(--_ngxb-toast-from, 0 0.75rem);
        scale: 0.96;
      }
    }
    @keyframes bs-toast-in {
      from {
        margin-block-end: var(--_ngxb-toast-away);
        translate: var(--_ngxb-toast-from, 0 0.75rem);
        scale: 0.96;
      }
    }

    /* Moved by nothing, so that what they draw at their edges is placed in them. */
    .bs-toast-tinted,
    .bs-toast-progress {
      translate: 0 0;
    }
    .bs-toast-tinted::before {
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0;
      inline-size: 0.25rem;
      content: '';
      background-color: var(--bs-theme-bg);
    }
    .bs-toast-progress::after {
      position: absolute;
      inset-block-end: 0;
      inset-inline: 0;
      block-size: 0.1875rem;
      content: '';
      background-color: var(--bs-theme-bg, var(--bs-fg-3));
      transform-origin: left;
    }
    .bs-toast-progress:dir(rtl)::after {
      transform-origin: right;
    }
    .bs-toast-progress.bs-toast-shown::after {
      animation: bs-toast-time var(--_ngxb-toast-time) linear forwards;
    }
    .bs-toast-progress:is(:hover, :focus-within)::after {
      animation-play-state: paused;
    }
    .bs-toast-progress:not(.show)::after {
      visibility: hidden;
    }
    @keyframes bs-toast-time {
      to {
        scale: 0 1;
      }
    }

    .bs-toast-icon {
      display: grid;
      flex: none;
      place-items: center;
      inline-size: 2rem;
      block-size: 2rem;
      margin-inline-start: 1rem;
      color: var(--bs-theme-fg, inherit);
      background-color: var(--bs-theme-bg-subtle, var(--bs-bg-2));
      border-radius: var(--bs-radius-5);
    }
    .toast-header > .bs-toast-icon {
      inline-size: 1.5rem;
      block-size: 1.5rem;
      margin-inline: 0 0.5rem;
      background-color: transparent;
    }

    .bs-toast-solid {
      --bs-toast-bg: var(--bs-theme-bg, var(--bs-fg-body));
      --bs-toast-color: var(--bs-theme-contrast, var(--bs-bg-body));
    }
    .bs-toast-solid::after {
      background-color: currentColor;
    }
    .bs-toast-solid :is(.toast-header, .bs-toast-icon) {
      color: inherit;
      background-color: transparent;
    }
    .bs-toast-solid .btn-close,
    .bs-toast-solid .bs-toast-action {
      color: inherit;
      border-color: currentColor;
    }
    :where(.toast-translucent) {
      --bs-toast-bg: color-mix(in srgb, var(--bs-bg-body) 85%, transparent);
    }

    @media (forced-colors: active) {
      .bs-toast-tinted::before,
      .bs-toast-progress::after {
        background-color: CanvasText;
      }
    }
  `,
})
class Styles {}

/** In the page once, and only if there may be a toast. */
@Service()
export class ToastStyles {
  constructor() {
    createComponent(Styles, { environmentInjector: inject(EnvironmentInjector) });
  }
}
