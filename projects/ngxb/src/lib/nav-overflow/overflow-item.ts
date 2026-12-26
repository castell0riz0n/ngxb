import { Component, input, viewChild } from '@angular/core';
import { BsPlacement } from '@whiteink/ngxb';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';

/** What the menu shows of a link or button in the nav. */
export interface HiddenLink {
  element: HTMLElement;
  text: string;
  /** None for a button. */
  href: string | null;
  isActive: boolean;
  current: string | null;
  isDisabled: boolean;
}

/** The last item of the nav: a button, and a menu with what does not fit. */
@Component({
  selector: 'bs-nav-overflow-item',
  imports: [BsMenu, BsMenuToggle],
  template: `
    <button type="button" class="nav-link nav-overflow-toggle" [bsMenuToggle]="menu">
      <span class="nav-overflow-icon">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <circle cx="3" cy="8" r="1.5" />
          <circle cx="8" cy="8" r="1.5" />
          <circle cx="13" cy="8" r="1.5" />
        </svg>
      </span>
      <span class="nav-overflow-text">{{ moreText() }}</span>
    </button>
    <div
      class="nav-overflow-menu"
      bsMenu
      #menu="bsMenu"
      [class]="panelClass()"
      [placement]="placement()"
    >
      @for (link of links(); track link.element) {
        @if (link.href !== null) {
          <a
            class="menu-item"
            [class]="itemClass()"
            [href]="link.href"
            [class.active]="link.isActive"
            [class.disabled]="link.isDisabled"
            [attr.aria-current]="link.current"
            [attr.aria-disabled]="link.isDisabled || null"
            [attr.tabindex]="link.isDisabled ? -1 : null"
            (click)="press($event, link)"
            >{{ link.text }}</a
          >
        } @else {
          <button
            type="button"
            class="menu-item"
            [class]="itemClass()"
            [class.active]="link.isActive"
            [attr.aria-current]="link.current"
            [disabled]="link.isDisabled"
            (click)="press($event, link)"
          >
            {{ link.text }}
          </button>
        }
      }
    </div>
  `,
  host: { class: 'nav-item nav-overflow-item' },
})
export class OverflowItem {
  readonly links = input.required<readonly HiddenLink[]>();
  readonly moreText = input.required<string>();
  readonly placement = input.required<BsPlacement>();
  readonly panelClass = input.required<string>();
  readonly itemClass = input.required<string>();
  readonly menu = viewChild.required(BsMenu);

  /** Presses the link in the nav, so that its router link or listener does the work. */
  protected press(event: MouseEvent, { element }: HiddenLink): void {
    // These open a tab or a window, which the browser can do with this link too.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    element.click();
  }
}
