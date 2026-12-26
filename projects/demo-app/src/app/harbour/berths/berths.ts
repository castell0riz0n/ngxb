import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { BsContextMenuItem } from '@whiteink/ngxb/context-menu';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { BsSelect } from '@whiteink/ngxb/select';
import { BsSplitter } from '@whiteink/ngxb/splitter';
import { BsTimeField } from '@whiteink/ngxb/time-input';
import {
  BsTimeline,
  BsTimelineChange,
  BsTimelineItem,
  BsTimelinePlace,
} from '@whiteink/ngxb/timeline';
import { BsToastService } from '@whiteink/ngxb/toast';
import { map } from 'rxjs';
import { DemoSettings } from '../../core/settings';
import { ANCHOR, BERTHS, Call, clashes } from '../data';
import { Harbour } from '../store';

const HOUR = 3_600_000;
const two = (part: number) => String(part).padStart(2, '0');

/** Which ship is at which berth, and when. What is pulled and what is typed is the same call. */
@Component({
  selector: 'app-harbour-berths',
  imports: [BsInputDatepicker, BsSelect, BsSplitter, BsTimeField, BsTimeline],
  templateUrl: './berths.html',
  styleUrl: './berths.scss',
})
export class Berths {
  private readonly toasts = inject(BsToastService);
  protected readonly harbour = inject(Harbour);
  protected readonly settings = inject(DemoSettings);
  protected readonly berths = BERTHS;
  protected readonly lanes = BERTHS.map((id) => ({ id, title: id }));
  protected readonly date = signal<Date | undefined>(new Date(2026, 11, 18));
  /** Side by side, two parts are too narrow on a phone. */
  protected readonly isNarrow = toSignal(
    inject(BreakpointObserver)
      .observe('(width < 768px)')
      .pipe(map(({ matches }) => matches)),
    { initialValue: false },
  );

  protected readonly clashing = computed(() => clashes(this.harbour.calls()));
  protected readonly names = computed(() =>
    this.harbour
      .calls()
      .filter(({ id }) => this.clashing().has(id))
      .map(({ ship }) => ship)
      .join(' and '),
  );
  protected readonly items = computed(() =>
    this.harbour.calls().map(({ id, ship, berth, start, end, after }): BsTimelineItem => {
      const isClash = this.clashing().has(id);
      return {
        id,
        title: isClash ? `${ship}, no room` : ship,
        start,
        end,
        laneId: berth,
        dependsOn: after,
        color: isClash ? 'var(--bs-danger-bg)' : undefined,
      };
    }),
  );

  protected readonly call = computed(() => {
    const calls = this.harbour.calls();
    return calls.find(({ id }) => id === this.harbour.call()) ?? calls[0];
  });
  protected readonly day = computed<string | null>(() => {
    const { start } = this.call();
    return `${start.getFullYear()}-${two(start.getMonth() + 1)}-${two(start.getDate())}`;
  });
  protected readonly time = computed<string | null>(() => {
    const { start } = this.call();
    return `${two(start.getHours())}:${two(start.getMinutes())}`;
  });
  protected readonly hours = computed(() => {
    const { start, end } = this.call();
    return Math.round((end.getTime() - start.getTime()) / HOUR);
  });

  protected readonly menu = (item: BsTimelineItem): BsContextMenuItem<BsTimelineItem>[] => {
    const call = this.harbour.calls().find(({ id }) => id === item.id)!;
    return [
      { label: 'Six hours later', icon: 'bi bi-clock', action: () => this.later(call, 6) },
      { label: 'A day later', icon: 'bi bi-calendar-plus', action: () => this.later(call, 24) },
      {
        label: 'Wait at anchor',
        icon: 'bi bi-life-preserver',
        disabled: call.berth === ANCHOR,
        action: () => this.harbour.changeCall(call.id, { berth: ANCHOR }),
      },
      { type: 'divider' },
      {
        label: 'Cancel the call',
        icon: 'bi bi-x-lg',
        danger: true,
        // The fields beside the plan need one.
        disabled: this.harbour.calls().length === 1,
        action: () => this.cancel(call),
      },
    ];
  };
  protected readonly placeMenu: BsContextMenuItem<BsTimelinePlace>[] = [
    { label: 'New call here', icon: 'bi bi-plus-lg', action: (place) => this.add(place) },
  ];

  private add({ start, laneId }: BsTimelinePlace): void {
    const id = `call-${++this.made}`;
    const end = new Date(start.getTime() + 12 * HOUR);
    const call = { id, ship: `New ship ${this.made}`, berth: String(laneId), start, end };
    this.harbour.calls.update((all) => [...all, call]);
    this.harbour.call.set(id);
  }
  private made = 0;

  private cancel({ id, ship }: Call): void {
    const undo = this.harbour.cancelCall(id);
    this.toasts.show(`${ship} does not come.`, { action: { label: 'Undo', run: undo } });
  }

  protected change(change: Partial<Call>): void {
    this.harbour.changeCall(this.call().id, change);
  }

  /** The plan never changes the calls itself. */
  protected move({ item, newStart, newEnd, newLaneId }: BsTimelineChange): void {
    const id = String(item.id);
    this.harbour.call.set(id);
    this.harbour.changeCall(id, { start: newStart, end: newEnd, berth: String(newLaneId) });
  }

  /** While someone types, a field has no value for a moment. */
  protected arrive(day: string | null, time: string | null): void {
    if (!day || !time) return;
    const start = new Date(`${day}T${time}`);
    this.change({ start, end: new Date(start.getTime() + this.hours() * HOUR) });
  }

  protected later(call: Call, hours: number): void {
    const { id, ship, start, end } = call;
    const move = (date: Date) => new Date(date.getTime() + hours * HOUR);
    this.harbour.changeCall(id, { start: move(start), end: move(end) });
    this.toasts.show(`${ship} comes ${hours} hours later.`, {
      action: { label: 'Undo', run: () => this.harbour.changeCall(id, { start, end }) },
    });
  }
}
