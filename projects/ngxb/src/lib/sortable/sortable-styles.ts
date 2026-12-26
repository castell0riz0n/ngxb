import {
  Component,
  createComponent,
  EnvironmentInjector,
  inject,
  Service,
  ViewEncapsulation,
} from '@angular/core';

/** A directive has no styles of its own. */
@Component({
  selector: 'bs-sortable-styles',
  template: '',
  encapsulation: ViewEncapsulation.None,
  styles: `
    .bs-sortable-handle {
      /* A finger on it moves the item, and everywhere else it scrolls. */
      touch-action: none;
      cursor: grab;
    }
    .bs-sortable-handle:disabled {
      cursor: default;
    }
    .bs-sortable-active {
      position: relative;
      z-index: 1;
      background-color: var(--ngxb-sortable-active-bg, var(--bs-bg-body));
      outline: 2px solid var(--ngxb-sortable-active-color, var(--bs-primary-base));
      box-shadow: var(--ngxb-sortable-active-shadow, var(--bs-box-shadow));
    }
    .bs-sortable-active .bs-sortable-handle {
      cursor: grabbing;
    }
    @media (forced-colors: active) {
      .bs-sortable-active {
        outline-color: Highlight;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      .bs-sortable-item[style*='transform']:not(.bs-sortable-active) {
        transition: transform 0.15s;
      }
    }
  `,
})
class Styles {}

@Service()
class SortableStyles {
  constructor() {
    createComponent(Styles, { environmentInjector: inject(EnvironmentInjector) });
  }
}

/** Puts the styles into the page. Call in an injection context. */
export const ɵinjectSortableStyles = (): void => void inject(SortableStyles);
