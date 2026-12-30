---
name: ngxb-dashboard
description: A dashboard with @whiteink/ngxb whose widgets people move, resize, add, remove and set up. Its layout as JSON, reading and editing, saving in the browser or on a server, failures and undo, widgets from a registry or from a template, and phones. Use it to build a dashboard, or to keep the layout of one.
---

# A dashboard with @whiteink/ngxb

## Choose

| What you have | Use |
| --- | --- |
| Widgets that people can add, more than one of a kind, or with settings | `provideBsDashboardWidgets` and items with a `type` |
| A few fixed widgets, written where the data is | `<bs-dashboard-widget widgetId="…">` in the template |
| Both | Both. They share one grid and one layout |
| A list in an order, without sizes | `[bsSortable]` |
| Two parts that share the room | `<bs-splitter>` |

## Start

The `id` of an item is that of its widget. `x` counts from where people begin to read, so one layout does for both directions.

```ts
import { Component, inject } from '@angular/core';
import { BsDashboard, BsDashboardLayout, BsDashboardWidget, BsLocalStorageDashboardAdapter } from '@whiteink/ngxb/dashboard';

@Component({
  selector: 'app-home',
  imports: [BsDashboard, BsDashboardWidget],
  template: `
    <bs-dashboard
      dashboardId="home"
      showToolbar
      [adapter]="adapter"
      [defaultLayout]="defaultLayout"
    >
      <bs-dashboard-widget widgetId="sales" title="Sales" icon="bi bi-graph-up">
        12 today
      </bs-dashboard-widget>
      <bs-dashboard-widget widgetId="news" title="News">Nothing new</bs-dashboard-widget>
    </bs-dashboard>
  `,
})
export class Home {
  protected readonly adapter = inject(BsLocalStorageDashboardAdapter);
  protected readonly defaultLayout: BsDashboardLayout = {
    version: 1,
    items: [
      { id: 'sales', x: 0, y: 0, cols: 6, rows: 2, minCols: 3 },
      { id: 'news', x: 6, y: 0, cols: 6, rows: 2 },
    ],
  };
}
```

- It is only for reading until `editable` is true. `showToolbar` has the button for that, and for adding, undo, redo and the reset. Without it, bind `[(editable)]` to a switch of your own.
- `rowHeight` is in pixels, and `gap`, too. Give a widget as many rows as its content needs: what does not fit scrolls in it.
- Another `compact` or `collision` changes where the others go, not what is saved.

## Widgets from a registry

One component can be several kinds. It injects `BsDashboardWidget` and reads `item()` and `config()`.

```ts
import { Component, computed, inject } from '@angular/core';
import { BsDashboard, BsDashboardLayout, BsDashboardWidget, provideBsDashboardWidgets } from '@whiteink/ngxb/dashboard';

@Component({ selector: 'app-sales', template: `Sales of the {{ period() }}` })
class Sales {
  private readonly widget = inject(BsDashboardWidget);
  protected readonly period = computed(() => this.widget.config()['period']);
}

@Component({
  selector: 'app-sales-settings',
  template: `<button (click)="widget.updateConfig({ period: 'year' })">The year</button>`,
})
class SalesSettings {
  protected readonly widget = inject(BsDashboardWidget);
}

@Component({
  selector: 'app-shop',
  imports: [BsDashboard],
  template: `<bs-dashboard showToolbar [defaultLayout]="layout" />`,
  providers: [
    provideBsDashboardWidgets({
      sales: {
        component: Sales,
        settings: SalesSettings,
        title: 'Sales',
        cols: 6,
        minCols: 3,
        multiple: true,
        config: { period: 'week' },
      },
    }),
  ],
})
export class Shop {
  protected readonly layout: BsDashboardLayout = {
    version: 1,
    items: [
      { id: 'sales', type: 'sales', x: 0, y: 0, cols: 6, rows: 2, config: { period: 'week' } },
    ],
  };
}
```

- Settings belong into `config`. It is saved with the layout, so it must survive JSON. A `title` in it is the name of the widget.
- In a template, a form for settings is an `ng-template` with `bsDashboardWidgetSettings` in the widget.
- With a limit, such as `minCols`, in the item and in the registry, the item wins.

## Save

- An adapter has `load`, `save` and perhaps `reset`, with Promises or Observables. A plain object will do. For a server, make a `BsHttpDashboardAdapter({ loadUrl: '/api/dashboards/:id' })` where you can call `inject()`.
- It waits for more changes and never has two saves on their way. What still waits is sent when people leave.
- When saving fails, the change stays and people can try again. `rollbackOnError` goes back instead. When loading fails, the default is shown and nothing is saved over what may be there, until `reload()` works.
- Without an adapter, listen to `(layoutSaveRequested)`, or bind `[(layout)]`.
- When you add a widget to `defaultLayout`, layouts that people have saved get it, too. You need not raise `version` for that. Do not use the `id` of an old widget for another one.

## From code

Everything that people can do is in `BsDashboardService`. What is in the dashboard injects it. To have it beside the dashboard, put `BsDashboardService` in the `providers` of the component around it, or read `service` of the `BsDashboard`.

```ts
import { Component, inject } from '@angular/core';
import { BsDashboard, BsDashboardLayout, BsDashboardService } from '@whiteink/ngxb/dashboard';

@Component({
  selector: 'app-board',
  imports: [BsDashboard],
  providers: [BsDashboardService],
  template: `
    <button [disabled]="!board.canUndo()" (click)="board.undo()">Undo</button>
    <bs-dashboard editable [defaultLayout]="layout" />
  `,
})
export class Board {
  protected readonly board = inject(BsDashboardService);
  protected readonly layout: BsDashboardLayout = { version: 1, items: [] };
}
```

## Mind

- Its own width counts, not that of the window. Below 768 pixels, widgets stand one above the other, as tall as what is in them, and people order them with buttons. That order is saved beside the grid, which stays as it was.
- A widget in a template lives on while it is hidden. Do not let it ask a server again and again. One of the registry is gone.
- A chart that has to be drawn anew hears it with a `ResizeObserver`, which also works on a phone, or `(widgetResize)` of the dashboard.
- On a phone a widget is at least as tall as its `rows`, and grows with what is in it. A chart that fills its widget needs `contain: size` and a `min-block-size`, or its own proportions make the widget very tall.
- Do not write your own handles for the keyboard: the arrow keys move a widget from its handle, Shift and the arrow keys resize it, and the menu has buttons for both.
- Texts, also those that are read out, are in `provideBsConfig({ dashboard: { labels } })`.
