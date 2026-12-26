import { CurrencyPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { BsAvatar } from '@whiteink/ngxb/avatar';
import { BsCell, BsColumn, BsDataGrid, BsGridToolbar, BsRowDetail } from '@whiteink/ngxb/table';

const NAMES = ['Sara Ahmadi', 'Reza Karimi', 'Mina Rad', 'Omid Tehrani', 'Leila Moradi'];

@Component({
  selector: 'app-custom-example',
  imports: [BsAvatar, BsCell, BsColumn, BsDataGrid, BsGridToolbar, BsRowDetail, CurrencyPipe],
  template: `
    <bs-data-grid
      aria-label="Bookings"
      selectable="multiple"
      [data]="bookings()"
      [rowId]="byId"
      [(selection)]="chosen"
      [pageSize]="5"
      [pageSizeOptions]="[5, 10]"
      [enableHeaderFilters]="false"
      showColumns
    >
      <ng-template bsGridToolbar>
        <button
          type="button"
          class="btn-solid theme-primary btn-sm"
          [disabled]="!chosen().length"
          (click)="pay()"
        >
          Mark {{ chosen().length }} as paid
        </button>
      </ng-template>
      <ng-container bsColumn="name" header="Passenger" width="14rem" sticky="start" sortable>
        <ng-template [bsCell]="bookings()" let-booking>
          <span class="d-flex gap-2 align-items-center">
            <bs-avatar size="sm" [name]="booking.name" alt="" />
            {{ booking.name }}
          </span>
        </ng-template>
      </ng-container>
      <ng-container bsColumn="paid" header="Status" width="9rem" sortable>
        <ng-template [bsCell]="bookings()" let-booking>
          <span class="badge" [class]="booking.paid ? 'theme-success' : 'theme-warning'">
            {{ booking.paid ? 'Paid' : 'Open' }}
          </span>
        </ng-template>
      </ng-container>
      <ng-container bsColumn="day" header="Day" type="date" width="9rem" sortable />
      <ng-container bsColumn="train" header="Train" width="12rem" />
      <ng-container bsColumn="price" header="Price" type="number" width="9rem" sortable>
        <ng-template [bsCell]="bookings()" let-booking>
          {{ booking.price | currency: 'EUR' }}
        </ng-template>
      </ng-container>
      <ng-container bsColumn="actions" header="Actions" width="7rem" sticky="end" interactive>
        <ng-template [bsCell]="bookings()" let-booking>
          <button
            type="button"
            class="btn-text theme-danger btn-sm"
            [attr.aria-label]="'Cancel the booking of ' + booking.name"
            (click)="cancel(booking.id)"
          >
            Cancel
          </button>
        </ng-template>
      </ng-container>
      <ng-template [bsRowDetail]="bookings()" let-booking>
        <p class="mb-0">{{ booking.name }} sits in coach {{ booking.coach }}, by the window.</p>
      </ng-template>
    </bs-data-grid>
  `,
})
export class CustomExample {
  protected readonly bookings = signal(
    Array.from({ length: 24 }, (_, index) => ({
      id: index,
      name: NAMES[index % 5],
      paid: index % 3 === 0,
      day: `2026-12-${String(1 + ((index * 11) % 28)).padStart(2, '0')}`,
      train: `IR ${100 + ((index * 37) % 400)}`,
      price: 18.5 + ((index * 23) % 90),
      coach: 1 + (index % 9),
    })),
  );
  protected readonly chosen = signal<readonly unknown[]>([]);
  protected readonly byId = (booking: { id: number }) => booking.id;

  protected pay() {
    const chosen = this.chosen();
    this.bookings.update((all) =>
      all.map((one) => (chosen.includes(one.id) ? { ...one, paid: true } : one)),
    );
    this.chosen.set([]);
  }

  protected cancel(id: number) {
    this.bookings.update((all) => all.filter((one) => one.id !== id));
  }
}
