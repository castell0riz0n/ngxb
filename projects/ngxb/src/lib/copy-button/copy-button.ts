import { Component, input, output } from '@angular/core';
import { ɵinjectBsConfig } from '@whiteink/ngxb';
import { BsCopy } from './copy';

/** A button with an icon that copies a text, and shows a check mark for a moment. */
@Component({
  selector: 'bs-copy-button',
  imports: [BsCopy],
  template: `
    <button
      #copy="bsCopy"
      type="button"
      class="btn-icon btn-text theme-secondary"
      [class]="size() ? 'btn-' + size() : ''"
      [bsCopy]="text()"
      [attr.aria-label]="ariaLabel() ?? label"
      (copySuccess)="copySuccess.emit($event)"
      (copyError)="copyError.emit($event)"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        @if (copy.copied()) {
          <path d="m3 8.5 3.5 3.5L13 4.5" />
        } @else {
          <path d="M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3" />
        }
      </svg>
    </button>
  `,
  // It is for the button inside.
  host: { '[attr.aria-label]': 'null' },
  styles: `
    :host {
      display: inline-flex;
    }
    svg {
      inline-size: 1em;
      block-size: 1em;
      fill: none;
      stroke: currentcolor;
      stroke-width: 1.25;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class BsCopyButton {
  readonly text = input.required<string>();
  readonly size = input<'xs' | 'sm' | 'lg'>();
  /** Default: `labels.copy` of the settings. With several on a page, say what each copies. */
  readonly ariaLabel = input<string>(undefined, { alias: 'aria-label' });
  /** Gives the text. */
  readonly copySuccess = output<string>();
  /** The browser refused. Gives its error. */
  readonly copyError = output<unknown>();

  protected readonly label = ɵinjectBsConfig().copyButton?.labels?.copy ?? 'Copy';
}
