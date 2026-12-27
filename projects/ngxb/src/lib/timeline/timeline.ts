import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import {
  ɵinjectLocale,
  BsDirectionality,
  ɵinjectBsConfig,
  ɵinjectClock,
  ɵweekendOf,
} from '@whiteink/ngxb';
import {
  BsContextMenu,
  BsContextMenuContent,
  BsContextMenuPoint,
} from '@whiteink/ngxb/context-menu';
import {
  BsCalendarGregorian,
  BsCalendarInput,
  BsDatepickerI18n,
  BsDatepickerI18nIntl,
  BsDateStruct,
  BsNumerals,
  ɵformatNumber,
  ɵjulianDayToDate,
  ɵresolveCalendar,
  ɵwithNumerals,
} from '@whiteink/ngxb/datepicker';
import {
  BsTimelineScale,
  buildRange,
  connect,
  DAY,
  fromMinutes,
  place,
  slotMinutes,
  snap,
  stack,
  toMinutes,
} from './timeline-math';

export interface BsTimelineItem<T = unknown> {
  id: string | number;
  title: string;
  /** On the user's own clock. */
  start: Date;
  /** Not included. A milestone needs none. */
  end?: Date;
  laneId?: string | number;
  /** The ids of items that have to end first. Lines lead from them to this one. */
  dependsOn?: readonly (string | number)[];
  /** A CSS colour for the edge, the fill and the diamond. */
  color?: string;
  /** From 0 to 1. */
  progress?: number;
  /** A point in time, shown as a diamond. */
  milestone?: boolean;
  /** `false` keeps this one where it is. */
  editable?: boolean;
  data?: T;
}

export interface BsTimelineLane {
  id: string | number;
  title: string;
}

/** An item was moved or resized. The timeline shows it there until `items` changes or `revert()` is called. */
export interface BsTimelineChange<T = unknown> {
  item: BsTimelineItem<T>;
  oldStart: Date;
  oldEnd: Date;
  newStart: Date;
  newEnd: Date;
  oldLaneId: string | number | undefined;
  newLaneId: string | number | undefined;
  /** Puts it back. Does nothing once `items` has changed. */
  revert(): void;
}

/** An empty place. */
export interface BsTimelinePlace {
  start: Date;
  end: Date;
  laneId: string | number | undefined;
}

export interface BsTimelineSlot extends BsTimelinePlace {
  event: MouseEvent | KeyboardEvent;
}

export interface BsTimelineItemEvent<T = unknown> {
  item: BsTimelineItem<T>;
  event: Event;
}

export interface BsTimelineLabels {
  /** The name of the whole timeline. */
  timeline: string;
  /** The buttons of `showNavigation`. */
  today: string;
  previous: string;
  next: string;
  /** What screen readers hear for an item. */
  item: (title: string, start: string, end: string | null, lane: string | null) => string;
  /** Added to an item with `dependsOn`, with the titles of the others. */
  after: (titles: string) => string;
  /** Said after an item was moved or resized with the keyboard. */
  moved: (title: string, start: string, end: string | null, lane: string | null) => string;
}

export interface BsTimelineConfig {
  calendar?: BsCalendarInput;
  locale?: string;
  numerals?: BsNumerals;
  /** The days off: 1 = Monday … 7 = Sunday. */
  weekendDays?: readonly number[];
  /** Decides the days off, too, if they are not set: the usual ones for such a week. */
  firstDayOfWeek?: number;
  /** Classes to add to every item. */
  itemClass?: string;
  labels?: Partial<BsTimelineLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    timeline?: BsTimelineConfig;
  }
}

const describe = (title: string, start: string, end: string | null, lane: string | null) =>
  [title, end ? `${start} – ${end}` : start, lane].filter(Boolean).join(', ');

const DEFAULT_LABELS: BsTimelineLabels = {
  timeline: 'Timeline',
  today: 'Today',
  previous: 'Previous',
  next: 'Next',
  item: describe,
  after: (titles) => `after ${titles}`,
  moved: describe,
};

/** What is inside an item, in place of its title. */
@Directive({ selector: 'ng-template[bsTimelineItem]' })
export class BsTimelineItemTemplate<T = unknown> {
  readonly template = inject<TemplateRef<{ $implicit: BsTimelineItem<T> }>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _: BsTimelineItemTemplate<T>,
    context: unknown,
  ): context is { $implicit: BsTimelineItem<T> } {
    return true;
  }
}

/** What is inside the name of a lane, in place of its title. */
@Directive({ selector: 'ng-template[bsTimelineLane]' })
export class BsTimelineLaneTemplate {
  readonly template = inject<TemplateRef<{ $implicit: BsTimelineLane }>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsTimelineLaneTemplate,
    context: unknown,
  ): context is { $implicit: BsTimelineLane } {
    return true;
  }
}

interface Times {
  start: number;
  end: number;
  laneId: string | number | undefined;
}

interface Drag extends Times {
  id: string | number;
}

type Mode = 'move' | 'start' | 'end';

/** Whether the browser means the same day by it. A Hijri calendar can be moved by one or two. */
function isDayOf(date: Date, calendar: string, { day }: BsDateStruct): boolean {
  const format = new Intl.DateTimeFormat('en-u-nu-latn', { calendar, day: 'numeric' });
  return Number(format.format(date)) === day;
}

/** Items in lanes along the time: across, down, or as a list of what happened. */
@Component({
  selector: 'bs-timeline',
  imports: [BsContextMenu, NgTemplateOutlet],
  template: `
    @if (isFeed()) {
      <ol
        class="feed"
        [class.alternating]="layout() === 'feed-alternating'"
        [attr.aria-label]="labels.timeline"
      >
        @for (entry of feed(); track entry.item.id) {
          <li class="entry" [style.--ngxb-timeline-item-color]="entry.item.color">
            <span class="dot" [class.milestone]="entry.item.milestone" aria-hidden="true"></span>
            <div class="body">
              <span class="when">{{ entry.when }}</span>
              <button
                type="button"
                class="what"
                [class]="classOf(entry.item)"
                [bsContextMenu]="itemMenu()"
                [bsContextMenuData]="entry.item"
                [bsContextMenuLabel]="entry.item.title"
                (click)="itemClick.emit({ item: entry.item, event: $event })"
                (dblclick)="itemDoubleClick.emit({ item: entry.item, event: $event })"
              >
                <ng-container
                  [ngTemplateOutlet]="template()?.template ?? plain"
                  [ngTemplateOutletContext]="{ $implicit: entry.item }"
                />
              </button>
            </div>
          </li>
        }
      </ol>
    } @else {
      @if (showNavigation()) {
        <div class="navigation">
          <button type="button" class="btn-outline theme-secondary btn-sm" (click)="goToToday()">
            {{ labels.today }}
          </button>
          <div class="btn-group">
            @for (step of steps; track step.by) {
              <button
                type="button"
                class="btn-outline theme-secondary btn-sm"
                [attr.aria-label]="step.label"
                (click)="move(step.by)"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" class="arrow" aria-hidden="true">
                  <path fill="none" stroke="currentcolor" stroke-width="2" [attr.d]="step.path" />
                </svg>
              </button>
            }
          </div>
          <div class="title" aria-live="polite">{{ title() }}</div>
        </div>
      }
      <div
        #scroller
        class="scroller"
        role="group"
        tabindex="0"
        [class.vertical]="orientation() === 'vertical'"
        [attr.aria-label]="labels.timeline"
        [style.--slots]="range().slots.length"
      >
        <div class="head" aria-hidden="true">
          @if (lanes().length) {
            <div class="corner"></div>
          }
          <div class="scale">
            @if (head().groups.length) {
              <div class="ticks">
                @for (group of head().groups; track group.jdn) {
                  <span class="tick" [style.--span]="group.span">{{ group.text }}</span>
                }
              </div>
            }
            <div class="ticks">
              @for (slot of head().slots; track slot.at) {
                <span class="tick" [class.is-today]="slot.today">{{ slot.text }}</span>
              }
            </div>
          </div>
        </div>
        @for (row of view(); track row.lane.id; let index = $index) {
          <div
            class="lane"
            [attr.role]="row.lane.title ? 'group' : null"
            [attr.aria-label]="row.lane.title || null"
          >
            @if (lanes().length) {
              <div class="label">
                @if (laneTemplate(); as slot) {
                  <ng-container
                    [ngTemplateOutlet]="slot.template"
                    [ngTemplateOutletContext]="{ $implicit: row.lane }"
                  />
                } @else {
                  {{ row.lane.title }}
                }
              </div>
            }
            <div
              #track
              class="track"
              [style.--rows]="row.rows"
              [bsContextMenu]="slotMenu()"
              [bsContextMenuDataAt]="(point) => slotAt(point, track, row.lane.id)"
              (click)="onSlot($event, track, row.lane.id)"
            >
              @for (weekend of range().weekends; track weekend.at) {
                <span
                  class="weekend"
                  [style.--at]="weekend.at"
                  [style.--span]="weekend.span"
                ></span>
              }
              @if (index === cursor().lane) {
                <div
                  class="cursor"
                  role="button"
                  tabindex="0"
                  [style.--at]="cursor().slot"
                  [attr.aria-label]="cursorLabel()"
                  (keydown)="onCursorKey($event)"
                ></div>
              }
              @if (now() !== null) {
                <span class="now" [style.--at]="now()"></span>
              }
              @for (bar of row.bars; track bar.item.id) {
                <div
                  class="item"
                  [class]="classOf(bar.item)"
                  role="button"
                  tabindex="0"
                  [class.milestone]="bar.item.milestone"
                  [class.can-change]="canChange(bar.item)"
                  [class.is-dragging]="drag()?.id === bar.item.id"
                  [style.--at]="bar.at"
                  [style.--size]="bar.size"
                  [style.--row]="bar.row"
                  [style.--ngxb-timeline-item-color]="bar.item.color"
                  [attr.data-id]="bar.item.id"
                  [bsContextMenu]="itemMenu()"
                  [bsContextMenuData]="bar.item"
                  [bsContextMenuLabel]="bar.item.title"
                  [attr.aria-label]="bar.label"
                  (pointerdown)="onDown($event, bar.item, 'move')"
                  (click)="onClick($event, bar.item)"
                  (dblclick)="itemDoubleClick.emit({ item: bar.item, event: $event })"
                  (keydown)="onKeydown($event, bar.item)"
                >
                  @if (bar.item.progress) {
                    <span class="fill" [style.--fill]="bar.item.progress"></span>
                  }
                  @if (canChange(bar.item) && !bar.item.milestone) {
                    <span
                      class="grip start"
                      (pointerdown)="onDown($event, bar.item, 'start')"
                    ></span>
                    <span class="grip end" (pointerdown)="onDown($event, bar.item, 'end')"></span>
                  }
                  <span class="text">
                    <ng-container
                      [ngTemplateOutlet]="template()?.template ?? plain"
                      [ngTemplateOutletContext]="{ $implicit: bar.item }"
                    />
                  </span>
                </div>
              }
            </div>
          </div>
        }
        @if (lines().length) {
          <svg class="lines" aria-hidden="true">
            @for (line of lines(); track $index) {
              <path [attr.d]="line" />
            }
          </svg>
        }
      </div>
      <span class="said" aria-live="polite">{{ said() }}</span>
    }
    <ng-template #plain let-item>{{ item.title }}</ng-template>
  `,
  styles: `
    :host {
      /* The text for screen readers is out of the flow, and stays in here. */
      position: relative;
      display: block;
    }
    .navigation {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      align-items: center;
      margin-block-end: 0.75rem;
    }
    .title {
      font-weight: 600;
    }
    .arrow:dir(rtl) {
      transform: scaleX(-1);
    }
    /* Not at the inline start: its lines are measured from the left, in both directions. */
    .lines {
      position: absolute;
      top: 0;
      left: 0;
      z-index: 1;
      inline-size: 1px;
      block-size: 1px;
      overflow: visible;
      pointer-events: none;
    }
    .lines > path {
      fill: none;
      stroke: var(--ngxb-timeline-dependency-color, var(--bs-fg-2));
      stroke-width: 1.5;
    }
    .scroller {
      position: relative;
      display: flex;
      flex-direction: column;
      overflow: auto;
      max-block-size: var(--ngxb-timeline-max-height, none);
      border: var(--bs-border-width) solid
        var(--ngxb-timeline-grid-color, var(--bs-border-color-translucent));
      border-radius: var(--bs-radius-3);
    }
    .scroller:focus-visible,
    .item:focus-visible,
    .cursor:focus-visible,
    .what:focus-visible {
      outline: var(--bs-focus-ring);
      outline-offset: calc(-1 * var(--bs-focus-ring-width));
    }
    .head,
    .lane {
      display: flex;
      inline-size: max-content;
      min-inline-size: 100%;
    }
    .head {
      position: sticky;
      inset-block-start: 0;
      z-index: 3;
      background: var(--bs-bg-body);
      font-size: var(--bs-font-size-sm);
    }
    .lane + .lane,
    .head + .lane {
      border-block-start: var(--bs-border-width) solid
        var(--ngxb-timeline-grid-color, var(--bs-border-color-translucent));
    }
    .corner,
    .label {
      position: sticky;
      inset-inline-start: 0;
      z-index: 2;
      flex: none;
      inline-size: var(--ngxb-timeline-label-size, 8rem);
      padding: 0.25rem 0.5rem;
      background: var(--bs-bg-body);
      border-inline-end: var(--bs-border-width) solid
        var(--ngxb-timeline-grid-color, var(--bs-border-color-translucent));
    }
    .scale,
    .ticks {
      display: flex;
    }
    .scale {
      flex-direction: column;
    }
    .tick {
      flex: none;
      box-sizing: border-box;
      inline-size: calc(var(--span, 1) * var(--ngxb-timeline-slot-size, 3rem));
      padding: 0.125rem 0.25rem;
      overflow: hidden;
      text-align: center;
      white-space: nowrap;
      text-overflow: ellipsis;
      border-inline-start: var(--bs-border-width) solid
        var(--ngxb-timeline-grid-color, var(--bs-border-color-translucent));
    }
    .tick.is-today {
      font-weight: 700;
    }
    .track {
      position: relative;
      flex: none;
      inline-size: calc(var(--slots) * var(--ngxb-timeline-slot-size, 3rem));
      block-size: calc(var(--rows) * var(--ngxb-timeline-row-size, 2rem) + 0.5rem);
      background: repeating-linear-gradient(
        to right,
        var(--ngxb-timeline-grid-color, var(--bs-border-color-translucent)) 0 var(--bs-border-width),
        transparent var(--bs-border-width) var(--ngxb-timeline-slot-size, 3rem)
      );
    }
    .weekend,
    .now {
      position: absolute;
      inset-block: 0;
      inset-inline-start: calc(var(--at) * var(--ngxb-timeline-slot-size, 3rem));
      inline-size: calc(var(--span) * var(--ngxb-timeline-slot-size, 3rem));
      background: var(--ngxb-timeline-weekend-bg, var(--bs-bg-2));
      pointer-events: none;
    }
    .cursor {
      position: absolute;
      inset-block: 0;
      inset-inline-start: calc(var(--at) * var(--ngxb-timeline-slot-size, 3rem));
      inline-size: var(--ngxb-timeline-slot-size, 3rem);
      pointer-events: none;
    }
    .now {
      z-index: 1;
      inset-inline-start: calc(var(--at) * 100%);
      inline-size: 2px;
      background: var(--ngxb-timeline-now-color, var(--bs-danger-bg));
    }
    .item {
      position: absolute;
      inset-inline-start: calc(var(--at) * 100%);
      inset-block-start: calc(var(--row) * var(--ngxb-timeline-row-size, 2rem) + 0.25rem);
      box-sizing: border-box;
      inline-size: calc(var(--size) * 100%);
      block-size: calc(var(--ngxb-timeline-row-size, 2rem) - 0.25rem);
      display: flex;
      align-items: center;
      overflow: hidden;
      color: var(--bs-fg-body);
      font-size: var(--bs-font-size-sm);
      background: var(--ngxb-timeline-item-bg, var(--bs-primary-bg-subtle));
      border-inline-start: 0.25rem solid var(--ngxb-timeline-item-color, var(--bs-primary-bg));
      border-radius: var(--bs-radius-3);
      cursor: pointer;
      user-select: none;
    }
    .item.can-change {
      cursor: grab;
      touch-action: none;
    }
    .item.is-dragging {
      z-index: 2;
      opacity: 0.8;
      cursor: grabbing;
    }
    .text {
      position: relative;
      padding-inline: 0.375rem;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .fill {
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0;
      inline-size: calc(var(--fill) * 100%);
      background: var(--ngxb-timeline-item-color, var(--bs-primary-bg));
      opacity: 0.25;
    }
    .grip {
      position: absolute;
      z-index: 1;
      inset-block: 0;
      inline-size: 0.5rem;
      cursor: ew-resize;
    }
    .grip.start {
      inset-inline-start: -0.25rem;
    }
    .grip.end {
      inset-inline-end: 0;
    }
    .item.milestone {
      inline-size: max-content;
      overflow: visible;
      background: none;
      border: 0;
      margin-inline-start: -0.5rem;
    }
    .item.milestone::before,
    .dot.milestone {
      content: '';
      flex: none;
      inline-size: 0.75rem;
      block-size: 0.75rem;
      margin-inline: 0.125rem;
      background: var(--ngxb-timeline-item-color, var(--bs-primary-bg));
      border-radius: 2px;
      rotate: 45deg;
    }

    /* Down: lanes side by side, and the time from the top. */
    .vertical {
      flex-direction: row;
    }
    .vertical :is(.head, .lane) {
      flex-direction: column;
      flex: 1 0 auto;
      inline-size: auto;
      min-inline-size: 0;
      block-size: max-content;
    }
    .vertical .head {
      flex: none;
      inset-block-start: auto;
      inset-inline-start: 0;
    }
    .vertical .lane {
      border-block-start: 0;
      border-inline-start: var(--bs-border-width) solid
        var(--ngxb-timeline-grid-color, var(--bs-border-color-translucent));
    }
    .vertical :is(.corner, .label) {
      inset-inline-start: auto;
      inset-block-start: 0;
      inline-size: auto;
      block-size: 2rem;
      box-sizing: border-box;
      text-align: center;
      border-inline-end: 0;
      border-block-end: var(--bs-border-width) solid
        var(--ngxb-timeline-grid-color, var(--bs-border-color-translucent));
    }
    .vertical .scale {
      flex-direction: row;
    }
    .vertical .ticks {
      flex-direction: column;
    }
    .vertical .tick {
      inline-size: auto;
      block-size: calc(var(--span, 1) * var(--ngxb-timeline-slot-size, 3rem));
      border-inline-start: 0;
      border-block-start: var(--bs-border-width) solid
        var(--ngxb-timeline-grid-color, var(--bs-border-color-translucent));
    }
    .vertical .track {
      inline-size: auto;
      min-inline-size: calc(var(--rows) * var(--ngxb-timeline-label-size, 8rem));
      block-size: calc(var(--slots) * var(--ngxb-timeline-slot-size, 3rem));
      background: repeating-linear-gradient(
        to bottom,
        var(--ngxb-timeline-grid-color, var(--bs-border-color-translucent)) 0 var(--bs-border-width),
        transparent var(--bs-border-width) var(--ngxb-timeline-slot-size, 3rem)
      );
    }
    .vertical :is(.weekend, .now) {
      inset-block: auto;
      inset-inline: 0;
      inset-block-start: calc(var(--at) * var(--ngxb-timeline-slot-size, 3rem));
      inline-size: auto;
      block-size: calc(var(--span) * var(--ngxb-timeline-slot-size, 3rem));
    }
    .vertical .cursor {
      inset-block: auto;
      inset-inline: 0;
      inset-block-start: calc(var(--at) * var(--ngxb-timeline-slot-size, 3rem));
      inline-size: auto;
      block-size: var(--ngxb-timeline-slot-size, 3rem);
    }
    .vertical .now {
      inset-block-start: calc(var(--at) * 100%);
      block-size: 2px;
    }
    .vertical .item {
      inset-block-start: calc(var(--at) * 100%);
      inset-inline-start: calc(var(--row) / var(--rows) * 100%);
      inline-size: calc(100% / var(--rows) - 0.25rem);
      block-size: calc(var(--size) * 100%);
      align-items: start;
      border-inline-start: 0;
      border-block-start: 0.25rem solid var(--ngxb-timeline-item-color, var(--bs-primary-bg));
    }
    .vertical .item.milestone {
      block-size: var(--ngxb-timeline-row-size, 2rem);
      margin-inline-start: 0;
      margin-block-start: -0.5rem;
      align-items: center;
      border: 0;
    }
    .vertical .fill {
      inset-block: 0 auto;
      inset-inline: 0;
      inline-size: auto;
      block-size: calc(var(--fill) * 100%);
    }
    .vertical .grip {
      inset-block: auto;
      inset-inline: 0;
      inline-size: auto;
      block-size: 0.5rem;
      cursor: ns-resize;
    }
    .vertical .grip.start {
      inset-block-start: -0.25rem;
    }
    .vertical .grip.end {
      inset-block-end: 0;
    }

    .said {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    /* A list of what happened, the newest last. */
    .feed {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .entry {
      position: relative;
      display: flex;
      gap: 0.75rem;
      padding-block-end: 1rem;
    }
    .entry::before {
      content: '';
      position: absolute;
      inset-block: 0.75rem -0.25rem;
      inset-inline-start: calc(0.5rem - 1px);
      border-inline-start: 2px solid
        var(--ngxb-timeline-grid-color, var(--bs-border-color-translucent));
    }
    .entry:last-child::before {
      display: none;
    }
    .dot {
      position: relative;
      flex: none;
      inline-size: 0.75rem;
      block-size: 0.75rem;
      margin: 0.375rem 0.125rem 0;
      background: var(--ngxb-timeline-item-color, var(--bs-primary-bg));
      border-radius: 50%;
    }
    .body {
      display: flex;
      flex-direction: column;
      align-items: start;
    }
    .when {
      color: var(--bs-fg-2);
      font-size: var(--bs-font-size-sm);
    }
    .what {
      padding: 0;
      color: inherit;
      font: inherit;
      text-align: start;
      background: none;
      border: 0;
      border-radius: var(--bs-radius-3);
    }
    @media (min-width: 576px) {
      .alternating .entry {
        inline-size: calc(50% + 0.5rem);
        margin-inline-start: calc(50% - 0.5rem);
      }
      .alternating .entry:nth-child(even) {
        flex-direction: row-reverse;
        margin-inline-start: 0;
      }
      .alternating .entry:nth-child(even)::before {
        inset-inline: auto calc(0.5rem - 1px);
      }
      .alternating .entry:nth-child(even) .body {
        align-items: end;
      }
      .alternating .entry:nth-child(even) .what {
        text-align: end;
      }
    }
  `,
})
export class BsTimeline<T = unknown> {
  private readonly config = ɵinjectBsConfig().timeline ?? {};
  private readonly appLocale = ɵinjectLocale();
  private readonly document = inject(DOCUMENT);
  private readonly i18n = inject(BsDatepickerI18n);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly clock = ɵinjectClock();
  private readonly direction = inject(BsDirectionality).dir;
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  protected readonly labels: BsTimelineLabels = { ...DEFAULT_LABELS, ...this.config.labels };

  readonly items = input<BsTimelineItem<T>[]>([]);
  /** Without lanes, all items are in one. */
  readonly lanes = input<BsTimelineLane[]>([]);
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** For `vertical`: lanes with the time from the top, or a list of what happened. */
  readonly layout = input<'grid' | 'feed' | 'feed-alternating'>('grid');
  readonly scale = input<BsTimelineScale>('day');
  /** A day that is shown: the first one, or with `month-grid` one of the first month. Today if not set. */
  readonly date = model<Date>();
  readonly visibleDays = input(7, { transform: numberAttribute });
  /** How many months `month-grid` shows. */
  readonly monthRange = input(1, { transform: numberAttribute });
  /** Shows buttons for the time before and after, and for today. Not above a feed, which has all items. */
  readonly showNavigation = input(false, { transform: booleanAttribute });
  readonly calendar = input<BsCalendarInput>();
  readonly locale = input<string>();
  readonly numerals = input<BsNumerals>();
  /** The days that are shaded: 1 = Monday … 7 = Sunday. Without it, the usual ones of the calendar. */
  readonly weekendDays = input<readonly number[]>();
  readonly editable = input(true, { transform: booleanAttribute });

  /** Classes for items, or a function that says them for each. */
  readonly itemClass = input<string | ((item: BsTimelineItem<T>) => string)>();
  /** A menu after a right click or a long press on an item. */
  readonly itemMenu = input<BsContextMenuContent<BsTimelineItem<T>> | null>();
  /** The same for empty places. */
  readonly slotMenu = input<BsContextMenuContent<BsTimelinePlace> | null>();

  readonly itemClick = output<BsTimelineItemEvent<T>>();
  readonly itemDoubleClick = output<BsTimelineItemEvent<T>>();
  readonly slotClick = output<BsTimelineSlot>();
  readonly itemDrop = output<BsTimelineChange<T>>();
  readonly itemResize = output<BsTimelineChange<T>>();

  protected readonly template = contentChild(BsTimelineItemTemplate);
  protected readonly laneTemplate = contentChild(BsTimelineLaneTemplate);

  protected readonly isFeed = computed(
    () => this.orientation() === 'vertical' && this.layout() !== 'grid',
  );
  private readonly cal = computed(() =>
    ɵresolveCalendar(this.calendar() ?? this.config.calendar ?? BsCalendarGregorian),
  );
  private readonly loc = computed(() =>
    ɵwithNumerals(
      this.locale() ?? this.config.locale ?? this.appLocale,
      this.numerals() ?? this.config.numerals,
    ),
  );
  private readonly ctx = computed(() => ({ calendar: this.cal(), locale: this.loc() }));
  private readonly step = computed(() => slotMinutes(this.scale()));

  protected readonly steps = [
    { by: -1, label: this.labels.previous, path: 'm10 3-5 5 5 5' },
    { by: 1, label: this.labels.next, path: 'm6 3 5 5-5 5' },
  ];
  private readonly day = computed(() =>
    Math.floor(toMinutes(this.date() ?? this.clock.today()) / DAY),
  );
  protected readonly title = computed(() => {
    const { start, end } = this.range();
    const options: Intl.DateTimeFormatOptions =
      this.scale() === 'month-grid' ? { month: 'long', year: 'numeric' } : { dateStyle: 'medium' };
    const [first, last] = [start, end - DAY].map((at) => this.format(fromMinutes(at), options));
    return first === last ? first : `${first} – ${last}`;
  });

  protected readonly range = computed(() => {
    const calendar = this.cal();
    const first = this.config.firstDayOfWeek ?? calendar.getFirstDayOfWeek();
    return buildRange(
      calendar,
      this.day(),
      this.scale(),
      this.visibleDays(),
      this.monthRange(),
      this.weekendDays() ?? this.config.weekendDays ?? ɵweekendOf(first),
    );
  });

  /** Where items are shown after a change that the app has not yet answered. */
  private readonly moved = linkedSignal({
    source: this.items,
    computation: () => new Map<string | number, Times>(),
  });
  protected readonly drag = signal<Drag | null>(null);
  protected readonly now = computed(() => {
    const time = this.clock.now();
    if (!time) return null;
    const now = toMinutes(time);
    const { start, end } = this.range();
    return now < start || now >= end ? null : place(now, this.range());
  });
  protected readonly said = signal('');

  private readonly hasLines = computed(
    () => !this.isFeed() && this.items().some(({ dependsOn }) => dependsOn?.length),
  );
  private readonly resized = signal(0);
  /** The paths from item to item. */
  protected readonly lines = signal<string[]>([]);

  /** The free place that the arrow keys move. */
  protected readonly cursor = linkedSignal({
    source: () => ({ range: this.range(), lanes: this.lanes() }),
    computation: () => ({ lane: 0, slot: 0 }),
  });
  private readonly cursorPlace = computed<BsTimelinePlace>(() => {
    const { lane, slot } = this.cursor();
    const start = this.range().slots[slot];
    return {
      start: fromMinutes(start),
      end: fromMinutes(start + this.step()),
      laneId: this.view()[lane].lane.id,
    };
  });
  protected readonly cursorLabel = computed(() => {
    const { start, end, laneId } = this.cursorPlace();
    const times = { start: toMinutes(start), end: toMinutes(end), laneId };
    return this.labels.item(...this.words({ id: '', title: '', start }, times));
  });
  private dragged = false;

  protected readonly head = computed(() => {
    const { slots, groups } = this.range();
    const today = Math.floor(toMinutes(this.clock.today()) / DAY);
    const subDay = this.step() < DAY;
    return {
      groups: groups.map((group) => ({
        ...group,
        text: subDay
          ? this.format(ɵjulianDayToDate(group.jdn), {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
            })
          : this.format(ɵjulianDayToDate(group.jdn), { month: 'long', year: 'numeric' }),
      })),
      slots: slots.map((at) => {
        const jdn = Math.floor(at / DAY);
        const text = subDay
          ? `${ɵformatNumber((at % DAY) / 60, this.loc(), 2)}:${ɵformatNumber(0, this.loc(), 2)}`
          : groups.length
            ? this.i18n.getDayNumerals(this.cal().fromJulianDay(jdn), this.ctx())
            : this.format(ɵjulianDayToDate(jdn), { weekday: 'narrow', day: 'numeric' });
        return { at, text, today: !subDay && jdn === today };
      }),
    };
  });

  protected readonly view = computed(() => {
    const range = this.range();
    const lanes: { id: string | number | undefined; title: string }[] = this.lanes().length
      ? this.lanes()
      : [{ id: undefined, title: '' }];
    return lanes.map((lane) => {
      const found = this.items()
        .map((item) => ({ item, ...this.times(item) }))
        .filter(
          ({ laneId, start, end }) =>
            (lane.id === undefined || laneId === lane.id) &&
            start < range.end &&
            Math.max(end, start + 1) > range.start,
        );
      const rows = stack(found);
      return {
        lane,
        rows: Math.max(1, ...rows.map((row) => row + 1)),
        bars: found.map(({ item, start, end }, i) => ({
          item,
          row: rows[i],
          at: place(start, range),
          size: place(end, range) - place(start, range),
          label: this.nameOf(item, { start, end, laneId: lane.id }),
        })),
      };
    });
  });

  protected readonly feed = computed(() =>
    [...this.items()]
      .sort((a, b) => +a.start - +b.start)
      .map((item) => ({ item, when: this.words(item, this.times(item))[1] })),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopDrag());
    // Lanes can be higher than their items, by a long name, so where a line goes has to be measured.
    afterRenderEffect((onCleanup) => {
      const scroller = this.scroller()?.nativeElement;
      if (!scroller || !this.hasLines()) return;
      this.lanes();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.resized.update((count) => count + 1));
      for (const element of [scroller, ...scroller.children]) observer.observe(element);
      onCleanup(() => observer.disconnect());
    });
    afterRenderEffect(() => {
      this.date();
      this.scale();
      this.orientation();
      this.direction();
      untracked(() => this.reveal());
    });
    afterRenderEffect(() => {
      this.view();
      this.orientation();
      this.direction();
      this.resized();
      const scroller = this.scroller()?.nativeElement;
      this.lines.set(scroller && this.hasLines() ? this.measure(scroller) : []);
    });
  }

  private measure(scroller: HTMLElement): string[] {
    const outer = scroller.getBoundingClientRect();
    const isVertical = this.orientation() === 'vertical';
    const way = !isVertical && this.isRtl() ? -1 : 1;
    const x = scroller.scrollLeft - outer.left - scroller.clientLeft;
    const y = scroller.scrollTop - outer.top - scroller.clientTop;
    const boxes = new Map(
      [...scroller.querySelectorAll<HTMLElement>('[data-id]')].map((element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        const box = { left: left + x, top: top + y, width, height };
        return [element.dataset['id'], box] as const;
      }),
    );
    const write = (along: number, across: number) =>
      isVertical ? `${across} ${along}` : `${along} ${across}`;
    return this.items().flatMap(({ id, dependsOn = [] }) => {
      const to = boxes.get(String(id));
      return dependsOn.flatMap((other) => {
        const from = boxes.get(String(other));
        // One of them is not in what is shown.
        if (!to || !from) return [];
        const corners = isVertical
          ? connect(
              [from.top + from.height, from.left + from.width / 2],
              [to.top, to.left + to.width / 2],
              1,
              from.width / 2 + 2,
            )
          : connect(
              [way === 1 ? from.left + from.width : from.left, from.top + from.height / 2],
              [way === 1 ? to.left : to.left + to.width, to.top + to.height / 2],
              way,
              from.height / 2 + 2,
            );
        const [along, across] = corners[corners.length - 1];
        const back = along - 5 * way;
        return [
          `M${corners.map((corner) => write(...corner)).join('L')}` +
            `M${write(back, across - 4)}L${write(along, across)}L${write(back, across + 4)}`,
        ];
      });
    });
  }

  /** Goes on, or back, by as much as is shown. */
  move(by: number): void {
    const calendar = this.cal();
    if (this.scale() === 'month-grid') {
      // From its first day, which each month has.
      const month = { ...calendar.fromJulianDay(this.day()), day: 1 };
      const next = calendar.getNext(month, 'm', by * Math.max(1, this.monthRange()));
      this.date.set(fromMinutes(calendar.toJulianDay(next) * DAY));
    } else {
      this.date.set(fromMinutes((this.day() + by * Math.max(1, this.visibleDays())) * DAY));
    }
  }

  goToToday(): void {
    this.date.set(this.clock.today());
    // Also when it is that date already, and someone has scrolled away.
    afterNextRender(() => this.reveal(), { injector: this.injector });
  }

  /** Scrolls to the day of `date`. */
  private reveal(): void {
    // Not with scrollBy(), which simulated browsers do not have.
    const scroller = this.scroller()?.nativeElement;
    const index = this.range().slots.findIndex((at) => at >= this.day() * DAY);
    const tick = scroller?.querySelectorAll('.ticks:last-child > .tick')[index];
    if (!scroller || !tick) return;
    const [box, view] = [tick.getBoundingClientRect(), scroller.getBoundingClientRect()];
    // It stays in view, over the lanes.
    const corner = scroller.querySelector('.corner')?.getBoundingClientRect();
    if (this.orientation() === 'vertical') {
      scroller.scrollTop += box.top - (corner?.bottom ?? view.top + scroller.clientTop);
    } else if (this.isRtl()) {
      scroller.scrollLeft += box.right - (corner?.left ?? view.right - scroller.clientLeft);
    } else {
      scroller.scrollLeft += box.left - (corner?.right ?? view.left + scroller.clientLeft);
    }
  }

  protected canChange(item: BsTimelineItem<T>): boolean {
    return this.editable() && item.editable !== false;
  }

  private times(item: BsTimelineItem<T>): Times {
    const drag = this.drag();
    if (drag?.id === item.id) return drag;
    const start = toMinutes(item.start);
    return (
      this.moved().get(item.id) ?? {
        start,
        end: item.milestone || !item.end ? start : toMinutes(item.end),
        laneId: item.laneId,
      }
    );
  }

  /** As the browser writes it, with the day and the names of `calendar` and `BsDatepickerI18n`. */
  private format(date: Date, options: Intl.DateTimeFormatOptions): string {
    const [ctx, i18n] = [this.ctx(), this.i18n];
    const { calendar, locale } = ctx;
    const id = calendar.intlId ?? 'gregory';
    const format = new Intl.DateTimeFormat(locale, { ...options, calendar: id });
    const jdn = Math.floor(toMinutes(date) / DAY);
    const day = calendar.fromJulianDay(jdn);
    const isSameDay = isDayOf(date, id, day);
    // Then the browser knows this calendar, and nobody has changed its names.
    if (calendar.intlId && isSameDay && i18n.constructor === BsDatepickerI18nIntl) {
      return format.format(date);
    }
    const parts = format.formatToParts(date).map(({ type, value }) => {
      if (type === 'day') return i18n.getDayNumerals(day, ctx);
      if (type === 'year') return i18n.getYearNumerals(day.year, ctx);
      if (type === 'weekday') {
        const width = options.weekday as 'short' | 'narrow' | 'long';
        return i18n.getWeekdayLabel((jdn % 7) + 1, width, ctx);
      }
      if (type !== 'month') return value;
      if (/^\p{Nd}+$/u.test(value)) return ɵformatNumber(day.month, locale, value.length);
      return options.month === 'long'
        ? i18n.getMonthFullName(day.month, day.year, ctx)
        : i18n.getMonthShortName(day.month, day.year, ctx);
    });
    return parts.join('');
  }

  /** The title, the start, the end and the lane, as people read them. */
  /** For screen readers, which do not see the lines. */
  private nameOf(item: BsTimelineItem<T>, times: Times): string {
    const name = this.labels.item(...this.words(item, times));
    const others = this.items().filter(({ id }) => item.dependsOn?.includes(id));
    if (!others.length) return name;
    return `${name}, ${this.labels.after(others.map(({ title }) => title).join(', '))}`;
  }

  private words(
    item: BsTimelineItem<T>,
    { start, end, laneId }: Times,
  ): [string, string, string | null, string | null] {
    const options: Intl.DateTimeFormatOptions =
      start % DAY || end % DAY
        ? { dateStyle: 'medium', timeStyle: 'short' }
        : { dateStyle: 'medium' };
    // The last day of an item that ends at midnight is the day before.
    const last = end % DAY ? end : end - DAY;
    return [
      item.title,
      this.format(fromMinutes(start), options),
      last > start ? this.format(fromMinutes(last), options) : null,
      this.lanes().find((lane) => lane.id === laneId)?.title ?? null,
    ];
  }

  protected classOf(item: BsTimelineItem<T>): string {
    const own = this.itemClass() ?? this.config.itemClass ?? '';
    return typeof own === 'function' ? own(item) : own;
  }

  protected onClick(event: MouseEvent, item: BsTimelineItem<T>): void {
    event.stopPropagation();
    // The click that ends a drag is not a click.
    if (!this.dragged) this.itemClick.emit({ item, event });
    this.dragged = false;
  }

  protected onSlot(event: MouseEvent, track: HTMLElement, laneId?: string | number): void {
    // Where a drag ends outside the item, the browser clicks the track.
    if (this.dragged) return;
    this.slotClick.emit({ ...this.slotAt(event, track, laneId), event });
  }

  protected slotAt(
    point: BsContextMenuPoint,
    track: HTMLElement,
    laneId: string | number | undefined,
  ): BsTimelinePlace {
    const { start, end } = this.range();
    const step = this.step();
    const at = start + Math.floor(((end - start) * this.fraction(track, point)) / step) * step;
    return { start: fromMinutes(at), end: fromMinutes(at + step), laneId };
  }

  /** How far along the time the pointer is in a track, from 0 to 1. */
  private fraction(track: HTMLElement, { clientX, clientY }: BsContextMenuPoint): number {
    const rect = track.getBoundingClientRect();
    if (this.orientation() === 'vertical') return (clientY - rect.top) / rect.height;
    const part = (clientX - rect.left) / rect.width;
    return this.isRtl() ? 1 - part : part;
  }

  private isRtl(): boolean {
    return getComputedStyle(this.host).direction === 'rtl';
  }

  private stopDrag = () => {};

  protected onDown(event: PointerEvent, item: BsTimelineItem<T>, mode: Mode): void {
    if (event.button !== 0 || !this.canChange(item)) return;
    event.stopPropagation();
    const track = (event.currentTarget as HTMLElement).closest<HTMLElement>('.track')!;
    const from = this.times(item);
    const whole = this.range().end - this.range().start;
    const origin = this.fraction(track, event);
    const { clientX, clientY } = event;
    let started = false;

    const onMove = (move: PointerEvent) => {
      // A few pixels are still a click.
      started ||= Math.hypot(move.clientX - clientX, move.clientY - clientY) > 4;
      if (!started) return;
      const delta = (this.fraction(track, move) - origin) * whole;
      const laneId = mode === 'move' ? this.laneAt(move, from.laneId) : from.laneId;
      this.drag.set({ id: item.id, ...this.change(from, mode, delta, laneId) });
    };
    const stop = () => {
      this.document.removeEventListener('pointermove', onMove);
      this.document.removeEventListener('pointerup', onUp);
      this.document.removeEventListener('pointercancel', stop);
      this.document.removeEventListener('keydown', onKey, true);
      this.drag.set(null);
    };
    const onUp = () => {
      const to = this.drag();
      stop();
      this.dragged = started;
      // No click follows where the pointer has left the item.
      setTimeout(() => (this.dragged = false));
      if (to) this.commit(item, from, to, mode);
    };
    const onKey = (key: KeyboardEvent) => {
      if (key.key !== 'Escape') return;
      key.stopPropagation();
      stop();
      if (!started) return;
      // The button is still down. Letting it go is not a click either.
      this.dragged = true;
      const done = () => setTimeout(() => (this.dragged = false));
      this.document.addEventListener('pointerup', done, { once: true });
    };
    this.stopDrag = stop;
    this.document.addEventListener('pointermove', onMove);
    this.document.addEventListener('pointerup', onUp);
    this.document.addEventListener('pointercancel', stop);
    this.document.addEventListener('keydown', onKey, true);
  }

  /** The lane under the pointer. */
  private laneAt(
    { clientX, clientY }: PointerEvent,
    fallback: string | number | undefined,
  ): string | number | undefined {
    const lanes = this.lanes();
    const index = [...this.host.querySelectorAll('.track')].findIndex((track) => {
      const { left, right, top, bottom } = track.getBoundingClientRect();
      return this.orientation() === 'vertical'
        ? clientX >= left && clientX < right
        : clientY >= top && clientY < bottom;
    });
    return lanes[index]?.id ?? fallback;
  }

  /** The times after a move or a resize by `delta` minutes, on the steps of the scale. */
  private change(
    from: Times,
    mode: Mode,
    delta: number,
    laneId: string | number | undefined,
  ): Times {
    const step = this.step();
    const by = snap(delta, step);
    if (mode === 'move') return { start: from.start + by, end: from.end + by, laneId };
    if (mode === 'start') {
      return { ...from, start: Math.min(snap(from.start + delta, step), from.end - step) };
    }
    return { ...from, end: Math.max(snap(from.end + delta, step), from.start + step) };
  }

  private commit(item: BsTimelineItem<T>, from: Times, to: Times, mode: Mode): boolean {
    if (from.start === to.start && from.end === to.end && from.laneId === to.laneId) return false;
    const moved = this.moved();
    this.moved.set(new Map(moved).set(item.id, to));
    (mode === 'move' ? this.itemDrop : this.itemResize).emit({
      item,
      oldStart: fromMinutes(from.start),
      oldEnd: fromMinutes(from.end),
      newStart: fromMinutes(to.start),
      newEnd: fromMinutes(to.end),
      oldLaneId: from.laneId,
      newLaneId: to.laneId,
      revert: () => {
        // Not the same map any more: the app has given new items since.
        if (this.moved().get(item.id) !== to) return;
        const next = new Map(this.moved());
        if (moved.has(item.id)) next.set(item.id, moved.get(item.id)!);
        else next.delete(item.id);
        this.moved.set(next);
      },
    });
    return true;
  }

  protected onCursorKey(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.slotClick.emit({ ...this.cursorPlace(), event });
      return;
    }
    if (!/^Arrow(Up|Down|Left|Right)$/.test(event.key)) return;
    event.preventDefault();
    const { alongTime, sign } = this.wayOf(event.key);
    const { lane, slot } = this.cursor();
    const next = alongTime ? { lane, slot: slot + sign } : { lane: lane + sign, slot };
    if (!this.view()[next.lane] || this.range().slots[next.slot] === undefined) return;
    this.cursor.set(next);
    this.said.set(this.cursorLabel());
    // It is drawn anew in another lane, and would lose the focus.
    setTimeout(() => {
      const cursor = this.host.querySelector<HTMLElement>('.cursor');
      cursor?.focus();
      cursor?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }

  private wayOf(key: string): { alongTime: boolean; sign: 1 | -1 } {
    const forward = this.isRtl() ? 'ArrowLeft' : 'ArrowRight';
    const sideways = key === 'ArrowLeft' || key === 'ArrowRight';
    return {
      alongTime: sideways !== (this.orientation() === 'vertical'),
      sign: key === 'ArrowDown' || key === forward ? 1 : -1,
    };
  }

  protected onKeydown(event: KeyboardEvent, item: BsTimelineItem<T>): void {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.itemClick.emit({ item, event });
      return;
    }
    if (!event.altKey || !this.canChange(item) || !event.key.startsWith('Arrow')) return;
    const { alongTime, sign } = this.wayOf(event.key);
    const from = this.times(item);
    let to: Times;
    if (alongTime) {
      const mode: Mode = event.shiftKey && !item.milestone ? 'end' : 'move';
      to = this.change(from, mode, sign * this.step(), from.laneId);
      event.preventDefault();
      if (!this.commit(item, from, to, mode)) return;
    } else {
      const lanes = this.lanes();
      const lane = lanes[lanes.findIndex((lane) => lane.id === from.laneId) + sign];
      event.preventDefault();
      if (event.shiftKey || !lane) return;
      to = { ...from, laneId: lane.id };
      this.commit(item, from, to, 'move');
    }
    this.said.set(this.labels.moved(...this.words(item, to)));
    // The item is drawn anew in another lane, and would lose the focus.
    setTimeout(() =>
      this.host.querySelector<HTMLElement>(`[data-id="${CSS.escape(String(item.id))}"]`)?.focus(),
    );
  }
}
