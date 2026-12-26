import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { BsButton } from '@whiteink/ngxb/button';
import { BsCopyButton } from '@whiteink/ngxb/copy-button';
import { BsEmptyState } from '@whiteink/ngxb/empty-state';
import { BsSelect } from '@whiteink/ngxb/select';
import {
  BsCell,
  BsCellEdit,
  BsColumn,
  BsDataGrid,
  BsFooterCell,
  BsGridEmpty,
  BsGridToolbar,
  BsRowDetail,
} from '@whiteink/ngxb/table';
import { BsToastService } from '@whiteink/ngxb/toast';
import { Cargo, CargoState, SHIPS, STATES } from '../data';
import { Harbour, server } from '../store';

/** What the largest crane can lift, in tonnes. */
const CRANE = 500;

/** All that is on the ships and on the quay. */
@Component({
  selector: 'app-harbour-manifest',
  imports: [
    BsButton,
    BsCell,
    BsColumn,
    BsCopyButton,
    BsDataGrid,
    BsEmptyState,
    BsFooterCell,
    BsGridEmpty,
    BsGridToolbar,
    BsRowDetail,
    BsSelect,
    CurrencyPipe,
  ],
  templateUrl: './manifest.html',
  styleUrl: './manifest.scss',
})
export class Manifest {
  private readonly toasts = inject(BsToastService);
  protected readonly harbour = inject(Harbour);
  protected readonly chosen = signal<readonly unknown[]>([]);
  protected readonly search = signal('');
  protected readonly noReceiver = signal(true);
  protected readonly states = STATES.map((value) => ({ value, label: value }));
  protected readonly ships = SHIPS.map(({ name }) => ({ value: name, label: name }));
  protected readonly themes: Record<CargoState, string> = {
    'On board': 'theme-secondary',
    Landed: 'theme-primary',
    Held: 'theme-warning',
    Released: 'theme-success',
  };

  protected readonly groups = [
    { value: 'ship', label: 'By ship' },
    { value: 'state', label: 'By state' },
  ];
  protected readonly labelOf = ({ label }: { label: string }) => label;
  protected readonly valueOf = ({ value }: { value: string }) => value;

  protected readonly held = computed(
    () => this.harbour.cargo().filter(({ state }) => state === 'Held').length,
  );
  protected readonly toRelease = computed(() =>
    this.harbour
      .cargo()
      .filter(({ number, state }) => state === 'Held' && this.chosen().includes(number)),
  );

  protected readonly isOpen = (cargo: Cargo) => cargo.state !== 'Released';
  protected readonly byNumber = (cargo: Cargo) => cargo.number;
  protected readonly heldRow = (cargo: Cargo) => (cargo.state === 'Held' ? 'theme-warning' : '');
  protected readonly heavy = (_: Cargo, weight: unknown) => (Number(weight) > 200 ? 'fw-bold' : '');

  protected async release(): Promise<void> {
    const numbers = this.toRelease().map(({ number }) => number);
    await server();
    this.harbour.release(numbers);
    this.chosen.set([]);
    this.toasts.show(`Released ${numbers.join(', ')}.`, { variant: 'success' });
  }

  /** A cell shows what someone wrote at once, and `revert` takes it back. */
  protected async write({ row, field, value, revert }: BsCellEdit<Cargo>): Promise<void> {
    await server();
    if (!value || Number(value) > CRANE) {
      revert();
      const reason = value ? `The crane lifts ${CRANE} tonnes at most.` : 'It cannot be empty.';
      this.toasts.show(`${row.number} stays as it was. ${reason}`, { variant: 'danger' });
      return;
    }
    this.harbour.changeCargo(row.number, { [field]: value });
    this.toasts.show(`${row.number} is changed.`, { variant: 'success' });
  }

  protected group(field: string | null): void {
    this.harbour.view.update((view) => ({ ...view, groupBy: field }));
  }

  protected clear(): void {
    this.harbour.view.update((view) => ({ ...view, filters: {} }));
    this.search.set('');
  }
}
