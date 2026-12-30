import type { Type } from '@angular/core';
import type { Observable } from 'rxjs';

/** Where a widget is, and what people have set in it. All of it survives JSON. */
export interface BsDashboardWidgetItem {
  /** Must not change, and belong to this widget only. */
  id: string;
  /** The name in `provideBsDashboardWidgets` of what is drawn. */
  type?: string;
  /** The first column, from 0, counted from where people begin to read. */
  x: number;
  /** The first row, from 0. */
  y: number;
  cols: number;
  /** Also of one that is collapsed: so tall it is when it opens again. */
  rows: number;
  minCols?: number;
  maxCols?: number;
  minRows?: number;
  maxRows?: number;
  /** Stays where it is, whatever happens around it. */
  locked?: boolean;
  /** Not shown, but its place and settings are kept. */
  hidden?: boolean;
  /** Only its header is shown, in one row. */
  collapsed?: boolean;
  /** What people have set in this widget. A `title` takes the place of the usual one. */
  config?: Record<string, unknown>;
}

export type BsDashboardBreakpoint = 'xl' | 'lg' | 'md' | 'sm' | 'xs';

export interface BsDashboardLayout {
  version: number;
  /** When it was saved, in UTC. */
  updatedAt?: string;
  items: BsDashboardWidgetItem[];
  /** Other places for some widths. Only `x`, `y`, `cols` and `rows` count here. */
  breakpoints?: Partial<Record<BsDashboardBreakpoint, BsDashboardWidgetItem[]>>;
}

/** Where widgets go when there is room: up, to where the line begins, or nowhere. */
export type BsDashboardCompact = 'vertical' | 'horizontal' | 'none';
/** What happens to a widget that another one is dropped on. */
export type BsDashboardCollision = 'push' | 'swap';
export type BsDashboardSaveState = 'idle' | 'saving' | 'saved' | 'error';

/** Where layouts are kept. A plain object will do. */
export interface BsDashboardPersistenceAdapter {
  /** `null` when nothing was saved. When it fails, nothing is saved over what may be there. */
  load(
    dashboardId: string,
  ): Promise<BsDashboardLayout | null> | Observable<BsDashboardLayout | null>;
  save(dashboardId: string, layout: BsDashboardLayout): Promise<void> | Observable<void>;
  /** Forgets it. Without this, a reset saves the default. */
  reset?(dashboardId: string): Promise<void> | Observable<void>;
}

/** A kind of widget that a dashboard can draw by itself. */
export interface BsDashboardWidgetDef {
  /** It injects `BsDashboardWidget` for its settings. */
  component: Type<unknown>;
  /** Without one, people cannot add it. */
  title?: string;
  /** Classes of an icon font, such as `bi bi-graph-up`. */
  icon?: string;
  /** Of a new one. Default 4 columns and 2 rows. */
  cols?: number;
  rows?: number;
  minCols?: number;
  maxCols?: number;
  minRows?: number;
  maxRows?: number;
  /** Whether there can be more than one. Default false. */
  multiple?: boolean;
  /** Whether it has a button to fill the window. Default false. */
  maximizable?: boolean;
  /** Of a new one. */
  config?: Record<string, unknown>;
  /** A form for its settings, shown in a drawer. It injects `BsDashboardWidget`, too. */
  settings?: Type<unknown>;
}

/** A widget is being resized, or was. */
export interface BsDashboardResize {
  item: BsDashboardWidgetItem;
  /** In pixels. */
  width: number;
  height: number;
}

/** What people can add. */
export interface BsDashboardCatalogEntry {
  title: string;
  icon?: string;
  /** Of a new widget. */
  type?: string;
  /** Of a hidden one that comes back. */
  id?: string;
}
