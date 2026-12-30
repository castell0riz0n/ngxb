import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  BsDashboard,
  BsDashboardCollision,
  BsDashboardCompact,
  BsDashboardLayout,
  BsDashboardWidget,
  BsDashboardWidgetHeader,
} from '@whiteink/ngxb/dashboard';

@Component({
  selector: 'app-inspector-example',
  imports: [BsDashboard, BsDashboardWidget, BsDashboardWidgetHeader, FormsModule, JsonPipe],
  template: `
    <div class="d-flex flex-wrap align-items-end gap-3 mb-3">
      <label>
        Compact
        <select name="compact" class="form-control" [(ngModel)]="compact">
          <option>vertical</option>
          <option>horizontal</option>
          <option>none</option>
        </select>
      </label>
      <label>
        Collision
        <select name="collision" class="form-control" [(ngModel)]="collision">
          <option>push</option>
          <option>swap</option>
        </select>
      </label>
      <label class="d-flex align-items-center gap-2 mb-2">
        <span class="switch"
          ><input name="editable" type="checkbox" role="switch" [(ngModel)]="editable"
        /></span>
        Edit
      </label>
      <button type="button" class="btn-outline theme-secondary" (click)="layout.set(start)">
        Write the first layout
      </button>
    </div>
    <bs-dashboard
      [defaultLayout]="start"
      [rowHeight]="56"
      [compact]="compact()"
      [collision]="collision()"
      [(editable)]="editable"
      [(layout)]="layout"
      (widgetResize)="
        log($event.item.id + ' is ' + $event.width.toFixed() + ' by ' + $event.height.toFixed())
      "
      (layoutSaveRequested)="log('To be saved now, at ' + $event.updatedAt)"
    >
      <bs-dashboard-widget widgetId="crew" title="Crew" icon="bi bi-people">
        Between 2 and 6 columns wide
      </bs-dashboard-widget>
      <bs-dashboard-widget widgetId="cargo" title="Cargo" icon="bi bi-box-seam" maximizable>
        Can fill the window
      </bs-dashboard-widget>
      <bs-dashboard-widget widgetId="weather" title="Weather" icon="bi bi-cloud-sun">
        <bs-dashboard-widget-header>
          <span class="badge theme-info">Rain</span>
        </bs-dashboard-widget-header>
        With a header of its own
      </bs-dashboard-widget>
      <bs-dashboard-widget widgetId="tide" title="Tide" icon="bi bi-water">
        Locked: it stays where it is
      </bs-dashboard-widget>
    </bs-dashboard>
    <div class="texts mt-3">
      <pre tabindex="0" role="group" aria-label="The layout" dir="ltr">{{ layout() | json }}</pre>
      <ol class="list-unstyled small" aria-label="What happened, the latest first">
        @for (entry of entries(); track $index) {
          <li>{{ entry }}</li>
        } @empty {
          <li>Move or resize a widget</li>
        }
      </ol>
    </div>
  `,
  styles: `
    .texts {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
      gap: 1rem;
    }
    pre {
      max-block-size: 18rem;
      padding: 0.75rem;
      margin: 0;
      overflow: auto;
      background: var(--bs-bg-1);
      border-radius: 0.5rem;
    }
  `,
})
export class InspectorExample {
  protected readonly start: BsDashboardLayout = {
    version: 1,
    items: [
      { id: 'crew', x: 0, y: 0, cols: 4, rows: 2, minCols: 2, maxCols: 6 },
      { id: 'cargo', x: 4, y: 0, cols: 5, rows: 3 },
      { id: 'weather', x: 0, y: 2, cols: 4, rows: 2 },
      { id: 'tide', x: 9, y: 0, cols: 3, rows: 2, locked: true },
    ],
  };
  protected readonly layout = signal<BsDashboardLayout | undefined>(this.start);
  protected readonly editable = signal(true);
  protected readonly compact = signal<BsDashboardCompact>('vertical');
  protected readonly collision = signal<BsDashboardCollision>('push');
  protected readonly entries = signal<string[]>([]);

  protected log(entry: string): void {
    this.entries.update((entries) => [entry, ...entries].slice(0, 8));
  }
}
