import {
  Component,
  createComponent,
  EnvironmentInjector,
  inject,
  Service,
  ViewEncapsulation,
} from '@angular/core';

/**
 * Where people choose the colors, as with the contrast themes of Windows, browsers take away
 * backgrounds. That is how Bootstrap shows most of the states that the directives set.
 */
@Component({
  // Angular takes components that look the same for one, and adds the styles of only the first.
  selector: 'bs-forced-colors',
  template: '',
  encapsulation: ViewEncapsulation.None,
  styles: `
    @media (forced-colors: active) {
      :is(.nav-link, .btn, [class*='btn-'], .list-group-item):is(
        [aria-selected='true'],
        [aria-pressed='true'],
        [aria-current='location']
      ),
      .table-active[aria-selected='true'],
      .menu-item.active[role='option'],
      .stepper-item.active::before {
        color: HighlightText;
        background-color: Highlight;
        border-color: Highlight;
        /* Or the browser puts a plate behind the text. */
        forced-color-adjust: none;
      }
      :is(.nav-link, .btn, [class*='btn-'], .list-group-item):is(
          [aria-selected='true'],
          [aria-pressed='true'],
          [aria-current='location']
        )
        *,
      .table-active[aria-selected='true'] *,
      .menu-item.active[role='option'] * {
        color: inherit;
      }
      .menu-item.active[role='option'] .check {
        forced-color-adjust: auto;
      }
      :is(.nav-link, .btn, [class*='btn-']):is(
          [aria-selected='true'],
          [aria-pressed='true'],
          [aria-current='location']
        ):focus-visible {
        outline-color: CanvasText;
      }
      :is(.list-group-item, .table-active)[aria-selected='true']:focus-visible {
        outline: 2px solid HighlightText;
        outline-offset: -4px;
      }
      :is(.list-group-item, .menu-item)[aria-disabled='true'] {
        color: GrayText;
      }
      .list-group-item[aria-selected='true'][aria-disabled='true'] {
        color: Canvas;
        background-color: GrayText;
        border-color: GrayText;
      }
      .nav-overflow-menu .menu-item.active {
        outline: 2px solid Highlight;
        outline-offset: -2px;
      }
      .strength-bar[role='meter'],
      .strength[role='meter'] .strength-segment {
        outline: 1px solid CanvasText;
      }
      .strength-bar[role='meter']::after,
      .strength[role='meter'] .strength-segment.active {
        background-color: Highlight;
      }
      .carousel-icon-prev,
      .carousel-icon-next,
      .carousel-icon-pause,
      .carousel-icon-play {
        background-color: ButtonText;
      }
      [aria-disabled='true'] > :is(.carousel-icon-prev, .carousel-icon-next) {
        background-color: GrayText;
      }
    }
  `,
})
class Styles {}

@Service()
class ForcedColors {
  constructor() {
    createComponent(Styles, { environmentInjector: inject(EnvironmentInjector) });
  }
}

/** Puts the styles into the page. Call in an injection context. */
export const ɵinjectForcedColors = (): void => void inject(ForcedColors);
