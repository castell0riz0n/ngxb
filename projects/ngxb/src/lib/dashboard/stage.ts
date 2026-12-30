import { InjectionToken, Signal } from '@angular/core';
import type { BsDashboardLabels } from './config';
import type { BsDashboardWidgetItem } from './model';

/** What people are holding, and where all would be if they let go now. */
export interface Drag {
  id: string;
  items: readonly BsDashboardWidgetItem[];
  /** How far it was pulled, in pixels of the window. */
  dx: number;
  dy: number;
  /** Only while it gets another size. */
  size?: { width: number; height: number };
}

/** In pixels. A step is a column or a row with the gap after it. */
export interface Metrics {
  stepX: number;
  stepY: number;
  gap: number;
}

/** What widgets need of the dashboard around them. */
export interface Stage {
  readonly labels: BsDashboardLabels;
  readonly instructionsId: string;
  readonly drag: Signal<Drag | null>;
  readonly metrics: Signal<Metrics>;
  isRtl(): boolean;
  startMove(down: PointerEvent, id: string): void;
  startResize(down: PointerEvent, id: string): void;
  nudge(id: string, dx: number, dy: number): void;
  grow(id: string, cols: number, rows: number): void;
  reorder(id: string, by: 1 | -1): void;
  remove(id: string): void;
}

export const STAGE = new InjectionToken<Stage>('BS_DASHBOARD_STAGE');
