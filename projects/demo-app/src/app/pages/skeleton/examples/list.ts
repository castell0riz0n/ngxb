import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsSkeleton } from '@whiteink/ngxb/skeleton';

@Component({
  selector: 'app-skeleton-list-example',
  imports: [BsSkeleton, FormsModule],
  template: `
    <label class="d-flex gap-2 mb-4">
      <input name="isLoading" type="checkbox" class="check" [(ngModel)]="isLoading" />
      Loading
    </label>
    <ul class="list-unstyled mb-0" [attr.aria-busy]="isLoading()">
      @for (guest of guests; track guest.name) {
        <li class="d-flex align-items-center gap-3 mb-4">
          @if (isLoading()) {
            <bs-skeleton shape="circle" />
            <bs-skeleton lines="2" width="16rem" />
          } @else {
            <span class="avatar" style="--bs-avatar-size: 3rem">{{ guest.name[0] }}</span>
            <div>
              <div class="fw-semibold">{{ guest.name }}</div>
              <div class="fg-2">{{ guest.trip }}</div>
            </div>
          }
        </li>
      }
    </ul>
  `,
})
export class ListExample {
  protected readonly isLoading = signal(true);
  protected readonly guests = [
    { name: 'Sara', trip: 'Three nights in Shiraz' },
    { name: 'Tom', trip: 'A week in Lisbon' },
    { name: 'Mina', trip: 'Two nights in Yazd' },
  ];
}
