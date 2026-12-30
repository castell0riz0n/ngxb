import { inject, InjectionToken, Provider, Type } from '@angular/core';
import type { BsDashboardWidgetDef } from './model';

/** The kinds of widgets by their names, which are the `type` of an item. */
export type BsDashboardWidgets = Record<string, Type<unknown> | BsDashboardWidgetDef>;

const WIDGETS = new InjectionToken<BsDashboardWidgets[]>('BS_DASHBOARD_WIDGETS');

/** What dashboards can draw by themselves: for the app, a route or one component. */
export function provideBsDashboardWidgets(widgets: BsDashboardWidgets): Provider {
  return { provide: WIDGETS, useValue: widgets, multi: true };
}

/** Call in an injection context. */
export function injectWidgets(): ReadonlyMap<string, BsDashboardWidgetDef> {
  const all = (inject(WIDGETS, { optional: true }) ?? []).flatMap((some) => Object.entries(some));
  return new Map(
    all.map(([name, one]) => [name, typeof one === 'function' ? { component: one } : one]),
  );
}
