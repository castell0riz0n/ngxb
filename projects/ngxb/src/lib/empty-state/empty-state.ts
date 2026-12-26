import { booleanAttribute, Component, input, numberAttribute } from '@angular/core';

/** Stands where there is nothing to show, and says what to do about it. */
@Component({
  selector: 'bs-empty-state',
  template: `
    <div class="icon" aria-hidden="true"><ng-content select="[bsEmptyIcon]" /></div>
    <div class="title" role="heading" [attr.aria-level]="headingLevel()">{{ title() }}</div>
    @if (description(); as description) {
      <p>{{ description }}</p>
    }
    <div class="actions"><ng-content select="[bsEmptyActions]" /></div>
  `,
  host: {
    '[class.is-compact]': 'compact()',
    // Else the browser would show it as a tooltip, too.
    '[attr.title]': 'null',
  },
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      align-items: center;
      padding: 3rem 1rem;
      text-align: center;
    }
    :host(.is-compact) {
      padding-block: 1rem;
    }
    .icon {
      display: flex;
      margin-block-end: 0.5rem;
      font-size: 3rem;
      line-height: 1;
      color: var(--bs-fg-3);
    }
    :host(.is-compact) .icon {
      margin-block-end: 0;
      font-size: 1.5rem;
    }
    .title {
      font-size: var(--bs-font-size-lg);
      font-weight: 600;
    }
    :host(.is-compact) .title {
      font-size: inherit;
    }
    p {
      max-inline-size: 28rem;
      margin: 0;
      color: var(--bs-fg-2);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      justify-content: center;
      margin-block-start: 0.5rem;
    }
    .icon:empty,
    .actions:empty {
      display: none;
    }
  `,
})
export class BsEmptyState {
  /** Why there is nothing. */
  readonly title = input.required<string>();
  /** What to do about it. */
  readonly description = input<string>();
  /** From 1 to 6, where it stands among the headings of the page. */
  readonly headingLevel = input(3, { transform: (value: unknown) => numberAttribute(value, 3) });
  /** Takes less room, for one in a menu or a card. */
  readonly compact = input(false, { transform: booleanAttribute });
}
