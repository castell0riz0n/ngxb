import {
  Component,
  createComponent,
  EnvironmentInjector,
  inject,
  Service,
  ViewEncapsulation,
} from '@angular/core';

/** For the whole page, since a floating button can be any button. */
@Component({
  selector: 'bs-fab-styles',
  template: '',
  encapsulation: ViewEncapsulation.None,
  styles: `
    [data-ngxb-place] {
      --ngxb-fab-edge: var(--ngxb-fab-offset, 1.5rem);
      position: fixed;
      z-index: var(--ngxb-fab-z, var(--bs-z-fixed, 1020));
      inline-size: fit-content;
    }
    [data-ngxb-place][data-ngxb-scope='container'] {
      position: absolute;
    }
    [data-ngxb-place^='bottom'] {
      inset-block-end: calc(var(--ngxb-fab-edge) + env(safe-area-inset-bottom, 0px));
    }
    [data-ngxb-place^='top'] {
      inset-block-start: calc(var(--ngxb-fab-edge) + env(safe-area-inset-top, 0px));
    }
    /* CSS only has the left and the right one. Both are the same on phones. */
    [data-ngxb-place$='start'] {
      inset-inline-start: calc(
        var(--ngxb-fab-edge) + max(env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px))
      );
    }
    [data-ngxb-place$='end'] {
      inset-inline-end: calc(
        var(--ngxb-fab-edge) + max(env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px))
      );
    }
    [data-ngxb-place$='center'] {
      inset-inline: 0;
      margin-inline: auto;
    }

    .bs-fab,
    .bs-fab-action {
      flex: none;
      padding: 0;
      line-height: 1;
      border-radius: var(--ngxb-fab-radius, 50rem);
      box-shadow: var(--ngxb-fab-shadow, var(--bs-box-shadow-lg));
    }
    .bs-fab {
      --ngxb-fab-own-size: var(--ngxb-fab-size, 3.5rem);
      block-size: var(--ngxb-fab-own-size);
      font-size: calc(var(--ngxb-fab-own-size) * 0.4);
    }
    .bs-fab:not([data-ngxb-place]),
    .bs-fab-action {
      position: relative;
    }
    .bs-fab:not(.bs-fab-extended) {
      inline-size: var(--ngxb-fab-own-size);
    }
    .bs-fab.btn-sm {
      --ngxb-fab-own-size: var(--ngxb-fab-size, 2.75rem);
    }
    .bs-fab.btn-lg {
      --ngxb-fab-own-size: var(--ngxb-fab-size, 4.5rem);
    }
    .bs-fab-extended {
      padding-inline: calc(var(--ngxb-fab-own-size) * 0.4);
      font-size: var(--bs-btn-font-size, 1rem);
    }
    :is(.bs-fab, .bs-fab-action) .badge {
      position: absolute;
      inset-block-start: -0.375rem;
      inset-inline-end: -0.375rem;
      font-size: 0.75rem;
    }

    .bs-fab[aria-expanded] :is(svg, .bi) {
      transition: rotate var(--ngxb-fab-duration, 0.2s);
    }
    .bs-fab[aria-expanded='true']:not(:has(.bs-fab-icon)) :is(svg, .bi) {
      rotate: var(--ngxb-fab-turn, 45deg);
    }
    .bs-fab-icon {
      display: inline-flex;
      transition:
        opacity var(--ngxb-fab-duration, 0.2s),
        scale var(--ngxb-fab-duration, 0.2s);
      @starting-style {
        opacity: 0;
        scale: 0.5;
      }
    }

    .bs-fab-backdrop {
      position: fixed;
      inset: 0;
      z-index: -1;
      visibility: hidden;
      background-color: var(--ngxb-fab-backdrop-bg, light-dark(rgb(0 0 0 / 40%), rgb(0 0 0 / 60%)));
      opacity: 0;
      transition:
        opacity var(--ngxb-fab-duration, 0.2s),
        visibility 0s var(--ngxb-fab-duration, 0.2s);
    }
    .bs-fab-backdrop.show {
      visibility: visible;
      opacity: 1;
      transition-delay: 0s;
    }

    .bs-fab-panel {
      --ngxb-fab-step: 0.03s;
      flex-direction: column;
      gap: var(--ngxb-fab-gap, 0.75rem);
      align-items: center;
      padding: 0;
      margin: 0;
      overflow: visible;
      color: inherit;
      visibility: hidden;
      background: none;
      border: 0;
      /* Waits for the last one, which the menu does before it takes the panel away. */
      transition: visibility 0s
        calc(var(--ngxb-fab-duration, 0.2s) + var(--ngxb-fab-count, 0) * var(--ngxb-fab-step));
    }
    .bs-fab-panel:popover-open {
      display: flex;
    }
    .bs-fab-panel.show {
      visibility: visible;
      transition-delay: 0s;
    }
    .bs-fab-panel[data-ngxb-flow='horizontal'] {
      flex-direction: row;
    }
    .bs-fab-action {
      --ngxb-fab-own-size: var(--ngxb-fab-action-size, 2.75rem);
      inline-size: var(--ngxb-fab-own-size);
      block-size: var(--ngxb-fab-own-size);
      font-size: calc(var(--ngxb-fab-own-size) * 0.4);
      opacity: 0;
      translate: 0 1rem;
      scale: 0.6;
      transition:
        opacity var(--ngxb-fab-duration, 0.2s),
        translate var(--ngxb-fab-duration, 0.2s),
        scale var(--ngxb-fab-duration, 0.2s);
      transition-delay: calc(var(--ngxb-fab-index, 0) * var(--ngxb-fab-step));
    }
    [data-ngxb-direction='down'] .bs-fab-action {
      translate: 0 -1rem;
    }
    [data-ngxb-flow='horizontal'] .bs-fab-action {
      translate: 0;
    }
    .bs-fab-panel.show .bs-fab-action {
      opacity: 1;
      translate: 0;
      scale: 1;
    }
    .bs-fab-panel.show .bs-fab-action[aria-disabled='true'] {
      cursor: not-allowed;
      opacity: var(--bs-btn-disabled-opacity, 0.65);
    }
    @starting-style {
      .bs-fab-panel.show .bs-fab-action {
        opacity: 0;
        translate: 0 1rem;
        scale: 0.6;
      }
      .bs-fab-panel.show[data-ngxb-direction='down'] .bs-fab-action {
        translate: 0 -1rem;
      }
      .bs-fab-panel.show[data-ngxb-flow='horizontal'] .bs-fab-action {
        translate: 0;
      }
    }

    .bs-fab-label {
      position: absolute;
      inset-block-start: 50%;
      inset-inline: auto;
      inline-size: max-content;
      max-inline-size: min(16rem, 60vw);
      padding: 0.375rem 0.625rem;
      overflow: hidden;
      font-size: var(--bs-font-size-sm, 0.875rem);
      font-weight: 400;
      line-height: 1.25;
      color: var(--ngxb-fab-label-color, var(--bs-fg-body));
      text-overflow: ellipsis;
      white-space: nowrap;
      background-color: var(--ngxb-fab-label-bg, var(--bs-bg-body));
      border: 1px solid var(--bs-border-color-translucent, transparent);
      border-radius: var(--bs-radius-3, 0.375rem);
      box-shadow: var(--bs-box-shadow-sm);
      translate: 0 -50%;
    }
    [data-ngxb-labels='left'] .bs-fab-label {
      right: calc(100% + 0.75rem);
    }
    [data-ngxb-labels='right'] .bs-fab-label {
      left: calc(100% + 0.75rem);
    }
    /* Beside each other, there is only room for one at a time. */
    [data-ngxb-flow='horizontal'] .bs-fab-label {
      inset: auto auto calc(100% + 0.5rem) 50%;
      visibility: hidden;
      translate: -50% 0;
    }
    [data-ngxb-flow='horizontal'] .bs-fab-action:is(:hover, :focus-visible) .bs-fab-label {
      visibility: visible;
    }

    .bs-fab-panel.bs-sheet {
      flex-direction: column;
      gap: 0;
      align-items: stretch;
      background-color: var(--bs-bg-body);
      transition: none;
    }
    .bs-sheet .bs-fab-action {
      gap: 1rem;
      justify-content: start;
      inline-size: auto;
      min-block-size: 3rem;
      padding-inline: 1.25rem;
      color: var(--bs-fg-body);
      background: none;
      border: 0;
      border-radius: 0;
      box-shadow: none;
      transition: none;
    }
    .bs-sheet .bs-fab-action:is(:hover, :focus-visible) {
      background-color: var(--bs-bg-2);
    }
    .bs-sheet .bs-fab-action .badge {
      position: static;
      order: 1;
    }
    .bs-sheet .bs-fab-action .bs-fab-label {
      position: static;
      padding: 0;
      font-size: 1rem;
      visibility: inherit;
      background: none;
      border: 0;
      box-shadow: none;
      translate: none;
    }

    @media (prefers-reduced-motion: reduce) {
      .bs-fab[aria-expanded] :is(svg, .bi),
      .bs-fab-icon {
        transition: none;
      }
      .bs-fab-panel {
        --ngxb-fab-step: 0s;
      }
      .bs-fab-action {
        transition-property: opacity;
      }
    }
    @media (forced-colors: active) {
      .bs-fab-panel.show .bs-fab-action[aria-disabled='true'] {
        color: GrayText;
        opacity: 1;
      }
    }
  `,
})
class Styles {}

@Service()
class FabStyles {
  constructor() {
    createComponent(Styles, { environmentInjector: inject(EnvironmentInjector) });
  }
}

/** Puts the styles into the page. Call in an injection context. */
export const injectFabStyles = (): void => void inject(FabStyles);
