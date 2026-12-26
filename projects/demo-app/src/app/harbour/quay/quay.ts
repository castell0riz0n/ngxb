import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BsAlert, BsAlertDismiss } from '@whiteink/ngxb/alert';
import { BsAvatar } from '@whiteink/ngxb/avatar';
import { BsButton } from '@whiteink/ngxb/button';
import { BsCountdown } from '@whiteink/ngxb/countdown';
import { BsDrawer, BsDrawerDismiss } from '@whiteink/ngxb/drawer';
import { BsProgress } from '@whiteink/ngxb/progress';
import { BsRange } from '@whiteink/ngxb/range';
import {
  BsSortable,
  BsSortableHandle,
  BsSortableItem,
  BsSortableMove,
} from '@whiteink/ngxb/sortable';
import { BsSparkline } from '@whiteink/ngxb/sparkline';
import { BsToastService } from '@whiteink/ngxb/toast';
import { Call, clock, ENOUGH, HIGH_WATER, NOW, QUAY, Ship, tide, underKeel } from '../data';
import { Harbour, server } from '../store';

/** The ships at the quay, seen from the water, which rises and falls with the time. */
@Component({
  selector: 'app-harbour-quay',
  imports: [
    BsAlert,
    BsAlertDismiss,
    BsAvatar,
    BsButton,
    BsCountdown,
    BsDrawer,
    BsDrawerDismiss,
    BsProgress,
    BsRange,
    BsSortable,
    BsSortableHandle,
    BsSortableItem,
    BsSparkline,
    RouterLink,
  ],
  templateUrl: './quay.html',
  styleUrl: './quay.scss',
})
export class Quay {
  private readonly toasts = inject(BsToastService);
  protected readonly harbour = inject(Harbour);
  protected readonly clock = clock;
  protected readonly now = NOW;
  protected readonly quay = QUAY;
  protected readonly enough = ENOUGH;
  protected readonly highWater = HIGH_WATER;
  protected readonly highest = tide(HIGH_WATER).toFixed(1);
  protected readonly untilHigh = (HIGH_WATER - NOW) * 60_000;
  /** The water at each hour of the day. */
  protected readonly tides = Array.from({ length: 25 }, (_, hour) => tide(hour * 60));
  protected readonly metres = [0, 100, 200, 300, 400, 500, 600];

  protected readonly time = signal(NOW);
  protected readonly water = computed(() => tide(this.time()));
  protected readonly height = computed(() => this.water().toFixed(1));
  protected readonly short = computed(() =>
    this.harbour
      .ships()
      .filter((ship) => this.keel(ship) < ENOUGH)
      .map(({ name }) => name),
  );

  protected readonly isShown = signal(false);
  private readonly chosen = signal('aurora');
  protected readonly shown = computed(() =>
    this.harbour.ships().find(({ id }) => id === this.chosen())!,
  );

  protected keel(ship: Ship): number {
    return underKeel(ship, this.time());
  }

  protected show(ship: Ship): void {
    this.chosen.set(ship.id);
    this.isShown.set(true);
  }

  protected readonly shipOf = ({ ship }: Call) => ship;

  protected reordered({ item, to, revert }: BsSortableMove<Call>): void {
    const text = to ? `${item.ship} is number ${to + 1} for the pilot.` : `${item.ship} is next.`;
    this.toasts.show(text, { action: { label: 'Undo', run: revert } });
  }

  protected async clear(ship: Ship): Promise<void> {
    await server();
    this.harbour.change(ship.id, { cleared: true });
    this.toasts.show(`${ship.name} may leave. The pilot is told.`, { variant: 'success' });
  }
}
