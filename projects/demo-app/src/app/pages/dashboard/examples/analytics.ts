import { Component, computed, inject, Service, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsCountdown } from '@whiteink/ngxb/countdown';
import {
  BsDashboard,
  BsDashboardLayout,
  BsDashboardPersistenceAdapter,
  BsDashboardWidget,
  provideBsDashboardWidgets,
} from '@whiteink/ngxb/dashboard';
import { BsNumberFormatPipe } from '@whiteink/ngxb/pipes';
import { BsSparkline } from '@whiteink/ngxb/sparkline';
import { BsCell, BsColumn, BsDataGrid } from '@whiteink/ngxb/table';

/** Stands in for a server: slow, and out of order when you want that. */
@Service()
class Server implements BsDashboardPersistenceAdapter {
  readonly isBroken = signal(false);
  readonly saves = signal(0);
  private readonly kept = new Map<string, string>();

  async load(id: string): Promise<BsDashboardLayout | null> {
    await this.answer();
    return JSON.parse(this.kept.get(id) ?? 'null');
  }

  async save(id: string, layout: BsDashboardLayout): Promise<void> {
    await this.answer();
    this.kept.set(id, JSON.stringify(layout));
    this.saves.update((count) => count + 1);
  }

  private async answer(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 700));
    if (this.isBroken()) throw new Error('The server is out of order.');
  }
}

/** One number, how it changed, and how it went on. One component is all four of them. */
@Component({
  selector: 'app-kpi',
  imports: [BsNumberFormatPipe, BsSparkline],
  template: `
    <div class="d-flex flex-wrap align-items-center gap-2">
      <strong class="font-tabular-nums">{{ kpi().value | bsNumber: kpi().format }}</strong>
      <span
        class="badge badge-subtle fg-body"
        [class]="kpi().isGood ? 'theme-success' : 'theme-danger'"
      >
        <i
          [class]="kpi().change < 0 ? 'bi bi-arrow-down' : 'bi bi-arrow-up'"
          aria-hidden="true"
        ></i>
        <bdi class="font-tabular-nums" dir="ltr">{{ kpi().change | bsNumber: percent }}</bdi>
      </span>
    </div>
    <bs-sparkline aria-label="The last eight weeks" [values]="kpi().weeks" />
  `,
  styles: `
    :host {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 0.5rem;
      min-block-size: 0;
    }
    strong {
      font-size: 1.5rem;
      line-height: 1.2;
    }
    bs-sparkline {
      flex: 1;
      inline-size: 100%;
      min-block-size: 2.5rem;
      /* It fills the widget, and does not make it taller on a phone. */
      contain: size;
    }
  `,
})
class Kpi {
  private readonly widget = inject(BsDashboardWidget);
  protected readonly percent = { style: 'percent', signDisplay: 'exceptZero' } as const;
  protected readonly kpi = computed(() => KPIS[this.widget.item().type!]);
}

interface Numbers {
  value: number;
  change: number;
  isGood: boolean;
  weeks: number[];
  format: Intl.NumberFormatOptions;
}
const KPIS: Record<string, Numbers> = {
  revenue: {
    value: 48250,
    change: 0.12,
    isGood: true,
    weeks: [31, 34, 33, 38, 37, 41, 43, 48],
    format: { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 },
  },
  orders: {
    value: 1284,
    change: 0.08,
    isGood: true,
    weeks: [9, 10, 9, 11, 11, 12, 11, 13],
    format: {},
  },
  visitors: {
    value: 32910,
    change: -0.03,
    isGood: false,
    weeks: [30, 33, 35, 34, 36, 35, 34, 33],
    format: {},
  },
  returns: {
    value: 0.021,
    change: -0.01,
    isGood: true,
    weeks: [4, 4, 3, 3, 3, 2, 2, 2],
    format: { style: 'percent', maximumFractionDigits: 1 },
  },
};

const SALES: Record<string, { label: string; value: number }[]> = {
  week: [5200, 6100, 5800, 7400, 8900, 9600, 5250].map((value, i) => ({
    label: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
    value,
  })),
  year: [31, 28, 34, 36, 33, 39, 41, 38, 43, 47, 58, 72].map((value, i) => ({
    label: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i],
    value: value * 1000,
  })),
};

/** Bars that fill the widget, however large people make it. */
@Component({
  selector: 'app-sales',
  imports: [BsNumberFormatPipe],
  template: `
    <p>Tea sold, in euros, {{ period() === 'year' ? 'by month' : 'this week' }}</p>
    <ul>
      @for (bar of bars(); track bar.label) {
        <li>
          <span class="bar" [style.block-size.%]="(100 * bar.value) / most()">
            <span class="font-tabular-nums">{{ bar.value | bsNumber: short }}</span>
          </span>
          <span class="label">{{ bar.label }}</span>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-block-size: 0;
    }
    p {
      margin-block-end: 0.5rem;
      font-size: 0.875rem;
      color: var(--bs-fg-2);
    }
    ul {
      display: flex;
      flex: 1;
      gap: 2px;
      min-block-size: 7rem;
      padding: 1.25rem 0 0;
      margin: 0;
      list-style: none;
    }
    li {
      display: grid;
      flex: 1;
      grid-template-rows: minmax(0, 1fr) auto;
      align-items: end;
      justify-items: center;
      min-inline-size: 0;
      font-size: 0.75rem;
      color: var(--bs-fg-2);
    }
    .bar {
      inline-size: 60%;
      max-inline-size: 2.5rem;
      background: var(--bs-primary-base);
      border-radius: 4px 4px 0 0;
    }
    .bar span {
      display: grid;
      place-content: end center;
      margin-block-start: -1.25rem;
    }
    li:hover {
      font-weight: 600;
      color: var(--bs-fg-body);
    }
    .label {
      inline-size: 100%;
      padding-block-start: 0.25rem;
      text-align: center;
      border-block-start: 1px solid var(--bs-border-color);
    }
  `,
})
class Sales {
  private readonly widget = inject(BsDashboardWidget);
  protected readonly short = { notation: 'compact' } as const;
  protected readonly period = computed(() => String(this.widget.config()['period']));
  protected readonly bars = computed(() => SALES[this.period()] ?? SALES['week']);
  protected readonly most = computed(() => Math.max(...this.bars().map(({ value }) => value)));
}

/** In the drawer. What it changes is seen at once, and saved with the layout. */
@Component({
  selector: 'app-sales-settings',
  imports: [FormsModule],
  template: `
    <label class="d-block mb-3">
      Name
      <input
        name="title"
        class="form-control"
        [ngModel]="widget.heading()"
        (ngModelChange)="widget.updateConfig({ title: $event || undefined })"
      />
    </label>
    <label class="d-block">
      Period
      <select
        name="period"
        class="form-control"
        [ngModel]="widget.config()['period']"
        (ngModelChange)="widget.updateConfig({ period: $event })"
      >
        <option value="week">This week</option>
        <option value="year">This year</option>
      </select>
    </label>
  `,
})
class SalesSettings {
  protected readonly widget = inject(BsDashboardWidget);
}

@Component({
  selector: 'app-latest-orders',
  imports: [BsCell, BsColumn, BsDataGrid, BsNumberFormatPipe],
  template: `
    <bs-data-grid
      aria-label="Latest orders"
      density="compact"
      [data]="orders"
      [rowId]="byId"
      [paginate]="false"
    >
      <ng-container bsColumn="id" header="Order" sortable />
      <ng-container bsColumn="tea" header="Tea" sortable />
      <ng-container bsColumn="total" header="Total" type="number" sortable>
        <ng-template [bsCell]="orders" let-order>
          {{ order.total | bsNumber: euros }}
        </ng-template>
      </ng-container>
    </bs-data-grid>
  `,
})
class LatestOrders {
  protected readonly euros = { style: 'currency', currency: 'EUR' } as const;
  protected readonly orders = [
    { id: 'T-1284', tea: 'Earl Grey, 250 g', total: 18.5 },
    { id: 'T-1283', tea: 'Sencha, 100 g', total: 12 },
    { id: 'T-1282', tea: 'Assam, 500 g', total: 27.9 },
    { id: 'T-1281', tea: 'Rooibos, 250 g', total: 9.75 },
    { id: 'T-1280', tea: 'Oolong, 100 g', total: 21 },
  ];
  protected readonly byId = (order: { id: string }) => order.id;
}

@Component({
  selector: 'app-sale-ends',
  imports: [BsCountdown],
  template: `
    <bs-countdown
      class="fs-2xl"
      aria-label="Until the winter sale ends"
      [duration]="{ hours: 5, minutes: 30 }"
    />
    <p class="fg-2 mb-0">Until the winter sale ends</p>
  `,
})
class SaleEnds {}

@Component({
  selector: 'app-activity',
  template: `
    <ul class="list-unstyled mb-0">
      @for (entry of entries; track entry.text) {
        <li class="d-flex gap-2 mb-3">
          <i [class]="entry.icon" aria-hidden="true"></i>
          <div>
            {{ entry.text }}
            <div class="fg-2 small">{{ entry.time }}</div>
          </div>
        </li>
      }
    </ul>
  `,
})
class Activity {
  protected readonly entries = [
    { icon: 'bi bi-bag', text: 'Mina bought three teas', time: '2 minutes ago' },
    { icon: 'bi bi-star', text: 'Tom gave the Sencha five stars', time: '14 minutes ago' },
    { icon: 'bi bi-truck', text: '32 parcels left the shop', time: 'An hour ago' },
    { icon: 'bi bi-box', text: 'New Assam has arrived', time: 'This morning' },
  ];
}

@Component({
  selector: 'app-notice',
  template: `<p class="mb-0">We count the stock on Friday, so no parcels leave after noon.</p>`,
})
class Notice {}

@Component({
  selector: 'app-note',
  imports: [FormsModule],
  template: `
    <textarea
      name="text"
      class="form-control flex-fill"
      placeholder="Write something down"
      [attr.aria-label]="widget.heading()"
      [ngModel]="widget.config()['text']"
      (ngModelChange)="widget.updateConfig({ text: $event })"
    ></textarea>
  `,
  styles: `
    :host {
      display: flex;
      flex: 1;
    }
    textarea {
      resize: none;
    }
  `,
})
class Note {
  protected readonly widget = inject(BsDashboardWidget);
}

const LAYOUT: BsDashboardLayout = {
  version: 1,
  items: [
    { id: 'notice', type: 'notice', x: 0, y: 0, cols: 12, rows: 1, locked: true },
    { id: 'revenue', type: 'revenue', x: 0, y: 1, cols: 3, rows: 2 },
    { id: 'orders', type: 'orders', x: 3, y: 1, cols: 3, rows: 2 },
    { id: 'visitors', type: 'visitors', x: 6, y: 1, cols: 3, rows: 2 },
    { id: 'returns', type: 'returns', x: 9, y: 1, cols: 3, rows: 2 },
    { id: 'sales', type: 'sales', x: 0, y: 3, cols: 8, rows: 4, config: { period: 'week' } },
    { id: 'sale', type: 'sale', x: 8, y: 3, cols: 4, rows: 2 },
    { id: 'activity', type: 'activity', x: 8, y: 5, cols: 4, rows: 5 },
    { id: 'latest', type: 'latest', x: 0, y: 7, cols: 8, rows: 3 },
  ],
};

const small = { component: Kpi, cols: 3, rows: 2, minCols: 2, minRows: 2 };

@Component({
  selector: 'app-analytics-example',
  imports: [BsDashboard, FormsModule],
  template: `
    <bs-dashboard
      dashboardId="tea-shop"
      showToolbar
      [adapter]="server"
      [defaultLayout]="layout"
      [rollbackOnError]="goesBack()"
      [(editable)]="editable"
    >
      <div bsDashboardActions class="d-flex flex-wrap gap-4 me-auto">
        <label class="d-flex align-items-center gap-2">
          <span class="switch"
            ><input name="editable" type="checkbox" role="switch" [(ngModel)]="editable"
          /></span>
          Edit
        </label>
        <label class="d-flex align-items-center gap-2">
          <span class="switch"
            ><input name="broken" type="checkbox" role="switch" [(ngModel)]="server.isBroken"
          /></span>
          The server is out of order
        </label>
        <label class="d-flex align-items-center gap-2">
          <span class="switch"
            ><input name="back" type="checkbox" role="switch" [(ngModel)]="goesBack"
          /></span>
          Go back when saving fails
        </label>
      </div>
    </bs-dashboard>
    <p class="mt-3 mb-0 fg-2">Saves on the server: {{ server.saves() }}</p>
  `,
  providers: [
    provideBsDashboardWidgets({
      revenue: { ...small, title: 'Revenue', icon: 'bi bi-cash-coin' },
      orders: { ...small, title: 'Orders', icon: 'bi bi-bag' },
      visitors: { ...small, title: 'Visitors', icon: 'bi bi-people' },
      returns: { ...small, title: 'Sent back', icon: 'bi bi-arrow-return-left' },
      sales: {
        component: Sales,
        settings: SalesSettings,
        title: 'Sales',
        icon: 'bi bi-bar-chart',
        cols: 6,
        rows: 4,
        minCols: 4,
        minRows: 3,
        maximizable: true,
        config: { period: 'week' },
      },
      latest: {
        component: LatestOrders,
        title: 'Latest orders',
        icon: 'bi bi-table',
        cols: 6,
        rows: 4,
        minCols: 4,
        maximizable: true,
      },
      activity: { component: Activity, title: 'Activity', icon: 'bi bi-activity', rows: 4 },
      sale: { component: SaleEnds, title: 'Winter sale', icon: 'bi bi-clock' },
      notice: { component: Notice, title: 'From the office', icon: 'bi bi-megaphone' },
      note: { component: Note, title: 'Note', icon: 'bi bi-sticky', cols: 3, multiple: true },
    }),
  ],
})
export class AnalyticsExample {
  protected readonly server = inject(Server);
  protected readonly layout = LAYOUT;
  protected readonly editable = signal(false);
  protected readonly goesBack = signal(false);
}
