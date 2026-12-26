export type BsSchedulerView = 'month' | 'week' | 'day';
export type BsSchedulerId = string | number;

/** Something that happens. Times are those of the clock on the wall, in the user's own zone. */
export interface BsSchedulerEvent<T = unknown> {
  /** Must not change, and belong to this event only. */
  id: BsSchedulerId;
  title: string;
  start: Date;
  /** The first moment after it. For whole days, midnight after the last one. */
  end: Date;
  allDay?: boolean;
  /** A colour of Bootstrap such as `success`, or any of CSS. Default `primary`. */
  color?: string;
  /** Shown below the title where there is room. */
  category?: string;
  /** Which column of the day view it belongs to, if there are `resources`. */
  resourceId?: BsSchedulerId;
  /** Whether it can be moved and resized. Default: what `editable` of the scheduler says. */
  editable?: boolean;
  /** Anything of your own. */
  data?: T;
}

/** A column of the day view, such as a room. */
export interface BsSchedulerResource {
  id: BsSchedulerId;
  title: string;
}

/** An empty place, or several. */
export interface BsSchedulerSlot {
  start: Date;
  end: Date;
  /** Whole days. */
  allDay: boolean;
  resourceId?: BsSchedulerId;
}

export interface BsSchedulerClick<T = unknown> {
  event: BsSchedulerEvent<T>;
  originalEvent: Event;
}

/** An event was moved or resized. The scheduler shows it there until `events` changes. */
export interface BsSchedulerChange<T = unknown> {
  event: BsSchedulerEvent<T>;
  oldStart: Date;
  oldEnd: Date;
  newStart: Date;
  newEnd: Date;
  oldResourceId?: BsSchedulerId;
  newResourceId?: BsSchedulerId;
  /** Puts it back, such as after an error of the server. Does nothing once `events` has changed. */
  revert(): void;
}

/** What is on the screen, for loading events. */
export interface BsSchedulerRange {
  start: Date;
  end: Date;
  view: BsSchedulerView;
}

/** Something outside that can be dragged in. */
export interface BsSchedulerExternalItem<T = unknown> {
  title: string;
  /** Default 60. */
  minutes?: number;
  data?: T;
}

export interface BsSchedulerExternalDrop extends BsSchedulerSlot {
  item: BsSchedulerExternalItem;
}

/** One day on the screen, or one resource of a day. */
export interface BsSchedulerColumn {
  jdn: number;
  resourceId?: BsSchedulerId;
}

/** Where an event is, in minutes. */
export interface BsSchedulerPlaced<T = unknown> {
  event: BsSchedulerEvent<T>;
  start: number;
  end: number;
  resourceId?: BsSchedulerId;
}
