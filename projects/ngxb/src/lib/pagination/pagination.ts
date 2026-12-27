import {
  booleanAttribute,
  Component,
  computed,
  inject,
  input,
  model,
  numberAttribute,
} from '@angular/core';
import { ɵinjectLocale, ɵBsInnerField, ɵinjectBsConfig } from '@whiteink/ngxb';
import { BsNumberInput } from '@whiteink/ngxb/number-input';

export interface BsPaginationLabels {
  /** The name of the list of pages for screen readers. */
  pages: string;
  first: string;
  previous: string;
  next: string;
  last: string;
  /** The name of a number for screen readers. */
  page: (page: string) => string;
  /** Beside the pages. The numbers are already written in the language. */
  summary: (from: string, to: string, total: string) => string;
  /** In place of the summary when there is nothing. */
  empty: string;
  pageSize: string;
  goToPage: string;
}

export interface BsPaginationConfig {
  /** Such as `'de-DE'`. Default is the `locale` of the app. */
  locale?: string;
  labels?: Partial<BsPaginationLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    pagination?: BsPaginationConfig;
  }
}

const LABELS: BsPaginationLabels = {
  pages: 'Pages',
  first: 'First page',
  previous: 'Previous page',
  next: 'Next page',
  last: 'Last page',
  page: (page) => `Page ${page}`,
  summary: (from, to, total) => `Showing ${from}–${to} of ${total} items`,
  empty: 'No items',
  pageSize: 'Items per page',
  goToPage: 'Go to page',
};

interface Item {
  id: string | number;
  /** 0 is a gap. */
  page: number;
  label: string;
  /** What to draw in place of the number. */
  arrow?: string;
  isCurrent?: boolean;
  /** Left out where there is little room. */
  isFar?: boolean;
  /** Not `disabled`: focus would be lost when someone gets to the end with the keyboard. */
  isOff?: boolean;
}

const clamp = (page: number, pages: number) => Math.min(Math.max(1, Math.floor(page) || 1), pages);

/** The first, the last and those around the page. 0 where some are missing, never for only one. */
function numbersAround(page: number, pages: number, max: number): number[] {
  if (pages <= max) return Array.from({ length: pages }, (_, index) => index + 1);
  const inside = max - 4;
  const start = Math.min(Math.max(page - Math.floor(inside / 2), 3), pages - 1 - inside);
  const around = Array.from({ length: inside }, (_, index) => start + index);
  const end = start + inside - 1;
  return [1, start > 3 ? 0 : 2, ...around, end < pages - 2 ? 0 : pages - 1, pages];
}

/** The pages of a long list, and what goes with them. It shows them, the app divides the list. */
@Component({
  selector: 'bs-pagination',
  exportAs: 'bsPagination',
  imports: [ɵBsInnerField, BsNumberInput],
  template: `
    <div class="all">
      @if (summary()) {
        <div class="summary" aria-live="polite">{{ summaryText() }}</div>
      }
      <nav [attr.aria-label]="ariaLabel() ?? labels.pages">
        <ul class="pagination mb-0">
          @for (item of items(); track item.id) {
            <li class="page-item" [class.far]="item.isFar">
              @if (item.page) {
                <button
                  type="button"
                  class="page-link font-tabular-nums"
                  [class.active]="item.isCurrent"
                  [class.disabled]="item.isOff"
                  [attr.aria-disabled]="item.isOff || null"
                  [attr.aria-current]="item.isCurrent ? 'page' : null"
                  [attr.aria-label]="item.label"
                  (click)="item.isOff || page.set(item.page)"
                >
                  @if (item.arrow; as arrow) {
                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                      <path [attr.d]="arrow" />
                    </svg>
                  } @else {
                    {{ write(item.page) }}
                  }
                </button>
              } @else {
                <span class="page-link disabled" aria-hidden="true">…</span>
              }
            </li>
          }
        </ul>
      </nav>
      @if (pageSizeOptions().length) {
        <label>
          {{ labels.pageSize }}
          <select
            bsInnerField
            class="form-control"
            [disabled]="disabled()"
            (change)="setSize($event)"
          >
            @for (size of sizes(); track size) {
              <option [value]="size" [selected]="size === pageSize()">{{ write(size) }}</option>
            }
          </select>
        </label>
      }
      @if (goToPage()) {
        <label>
          {{ labels.goToPage }}
          <input
            bsInnerField
            #field="bsNumberInput"
            bsNumberInput
            class="form-control"
            enterkeyhint="go"
            [decimals]="0"
            [locale]="currentLocale()"
            [disabled]="disabled()"
            (keydown.enter)="$event.preventDefault(); goTo(field)"
          />
        </label>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      container-type: inline-size;
    }
    .all {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem 1.5rem;
      align-items: center;
      justify-content: space-between;
    }
    label {
      display: flex;
      gap: 0.5rem;
      align-items: center;
    }
    select {
      inline-size: auto;
    }
    /* Bootstrap keeps the arrow on the right, and dark when only the system is dark. */
    select:dir(rtl) {
      --bs-control-select-bg-position: left 0.75rem center;
    }
    @media (prefers-color-scheme: dark) {
      :host-context(:root:not([data-bs-theme])) select {
        background-image: var(--bs-control-select-bg-dark);
      }
    }
    input {
      inline-size: 5rem;
    }
    path {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    svg:dir(rtl) {
      scale: -1 1;
    }
    /* Only the arrows and the page itself. */
    @container (width < 32rem) {
      .far {
        display: none;
      }
    }
  `,
})
export class BsPagination {
  /** From 1. */
  readonly page = model(1);
  /** How many items there are on all pages. */
  readonly total = input.required({ transform: numberAttribute });
  readonly pageSize = model(10);
  /** Sizes to choose from. Without any there is nothing to choose. */
  readonly pageSizeOptions = input<readonly number[]>([]);
  /** The most numbers and gaps to show, at least 7. */
  readonly maxPages = input(7, { transform: numberAttribute });
  /** A field for the number of a page. */
  readonly goToPage = input(false, { transform: booleanAttribute });
  /** Which items are shown, and how many there are. */
  readonly summary = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Such as `'de-DE'`. */
  readonly locale = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: 'aria-label' });

  private readonly config = ɵinjectBsConfig().pagination ?? {};
  protected readonly labels = { ...LABELS, ...this.config.labels };
  private readonly appLocale = ɵinjectLocale();
  protected readonly currentLocale = computed(
    () => this.locale() ?? this.config.locale ?? this.appLocale,
  );
  private readonly format = computed(() => new Intl.NumberFormat(this.currentLocale()));

  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  /** The page may be one that is no longer there. */
  private readonly current = computed(() => clamp(this.page(), this.pageCount()));

  protected readonly items = computed<readonly Item[]>(() => {
    const [current, count, disabled] = [this.current(), this.pageCount(), this.disabled()];
    const arrow = (label: string, page: number, path: string): Item => ({
      id: label,
      page,
      label,
      arrow: path,
      isOff: disabled || page === current,
    });
    const numbers = numbersAround(current, count, Math.max(7, this.maxPages()));
    return [
      arrow(this.labels.first, 1, 'M12 3L7 8l5 5M4 3v10'),
      arrow(this.labels.previous, Math.max(1, current - 1), 'M10 3L5 8l5 5'),
      ...numbers.map((page, index): Item => ({
        id: page || `gap ${index}`,
        page,
        label: this.labels.page(this.write(page)),
        isCurrent: page === current,
        isFar: page !== current,
        isOff: disabled && page !== current,
      })),
      arrow(this.labels.next, Math.min(count, current + 1), 'M6 3l5 5-5 5'),
      arrow(this.labels.last, count, 'M4 3l5 5-5 5M12 3v10'),
    ];
  });
  protected readonly summaryText = computed(() => {
    const [total, size, page] = [this.total(), this.pageSize(), this.current()];
    if (!total) return this.labels.empty;
    const from = (page - 1) * size + 1;
    const to = Math.min(page * size, total);
    return this.labels.summary(this.write(from), this.write(to), this.write(total));
  });
  /** Also the one that is not among them. */
  protected readonly sizes = computed(() =>
    [...new Set([...this.pageSizeOptions(), this.pageSize()])].sort((a, b) => a - b),
  );

  protected write(value: number): string {
    return this.format().format(value);
  }

  protected setSize(event: Event): void {
    this.pageSize.set(Number((event.target as HTMLSelectElement).value));
    this.page.set(1);
  }

  protected goTo(field: BsNumberInput): void {
    const page = field.value();
    if (page === null) return;
    this.page.set(clamp(page, this.pageCount()));
    field.value.set(null);
  }
}
