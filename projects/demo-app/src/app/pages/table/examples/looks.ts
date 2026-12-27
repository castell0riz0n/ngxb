import { Component, computed, signal } from '@angular/core';
import type { BsAppearance } from '@whiteink/ngxb';
import { BsColumn, BsDataGrid } from '@whiteink/ngxb/table';

interface Berth {
  id: number;
  ship: string;
  berth: string;
  hours: number;
}

const SHIPS = ['Aurora', 'Blue Heron', 'Caspian Star', 'Dolfin', 'Ester', 'Fjord Lady'];

@Component({
  selector: 'app-looks-example',
  imports: [BsColumn, BsDataGrid],
  template: `
    <div class="btn-group mb-3" role="group" aria-label="Look">
      @for (one of looks; track one.name) {
        <button
          type="button"
          class="btn-outline theme-secondary"
          [class.active]="look() === one"
          [attr.aria-pressed]="look() === one"
          (click)="look.set(one)"
        >
          {{ one.name }}
        </button>
      }
    </div>
    <div [class]="look().name.toLowerCase()">
      <bs-data-grid
        aria-label="Berths"
        [data]="berths"
        [rowId]="byId"
        [paginate]="false"
        selectable="multiple"
        [selection]="[2]"
        [appearance]="look().appearance"
        [rowClass]="late"
      >
        <ng-container bsColumn="ship" header="Ship" sortable cellClass="fw-semibold" />
        <ng-container bsColumn="berth" header="Berth" align="center" />
        <ng-container bsColumn="hours" header="Hours" type="number" sortable [cellClass]="long" />
      </bs-data-grid>
    </div>
    <pre class="mt-3 mb-0" tabindex="0"><code>{{ css() }}</code></pre>
  `,
  styles: `
    .ledger {
      --ngxb-data-grid-header-bg: var(--bs-bg-2);
      --ngxb-data-grid-row-stripe-bg: var(--bs-bg-1);
      --ngxb-data-grid-cell-padding-y: 0.375rem;
    }
    .soft {
      --ngxb-data-grid-header-color: var(--bs-fg-2);
      --ngxb-data-grid-header-font-size: var(--bs-font-size-sm);
      --ngxb-data-grid-row-hover-bg: var(--bs-primary-bg-subtle);
      --ngxb-data-grid-row-selected-bg: var(--bs-primary-bg-muted);
      --ngxb-data-grid-cell-padding-x: 1rem;
      --ngxb-data-grid-cell-padding-y: 0.75rem;
    }
  `,
})
export class LooksExample {
  protected readonly looks: { name: string; appearance: BsAppearance; css: string[] }[] = [
    { name: 'Plain', appearance: 'default', css: [] },
    {
      name: 'Ledger',
      appearance: 'default',
      css: [
        '--ngxb-data-grid-header-bg: var(--bs-bg-2)',
        '--ngxb-data-grid-row-stripe-bg: var(--bs-bg-1)',
        '--ngxb-data-grid-cell-padding-y: 0.375rem',
      ],
    },
    {
      name: 'Soft',
      appearance: 'elevated',
      css: [
        '--ngxb-data-grid-header-color: var(--bs-fg-2)',
        '--ngxb-data-grid-header-font-size: var(--bs-font-size-sm)',
        '--ngxb-data-grid-row-hover-bg: var(--bs-primary-bg-subtle)',
        '--ngxb-data-grid-row-selected-bg: var(--bs-primary-bg-muted)',
        '--ngxb-data-grid-cell-padding-x: 1rem',
        '--ngxb-data-grid-cell-padding-y: 0.75rem',
      ],
    },
  ];
  protected readonly look = signal(this.looks[2]);
  protected readonly css = computed(() => {
    const { appearance, css } = this.look();
    const lines = css.map((line) => `  ${line};\n`).join('');
    return `/* appearance="${appearance}" */\nbs-data-grid {\n${lines}}`;
  });
  protected readonly berths: Berth[] = SHIPS.map((ship, index) => ({
    id: index,
    ship,
    berth: `Quay ${1 + (index % 3)}`,
    hours: 4 + ((index * 13) % 40),
  }));
  protected readonly byId = (berth: Berth) => berth.id;
  /** The colours of a theme reach all cells of a row. */
  protected readonly late = (berth: Berth) => (berth.hours > 40 ? 'theme-warning' : '');
  protected readonly long = (_: Berth, hours: unknown) => (Number(hours) > 24 ? 'fw-bold' : '');
}
