import { Component, computed, signal } from '@angular/core';
import { BsPagination } from '@whiteink/ngxb/pagination';

@Component({
  selector: 'app-basic-example',
  imports: [BsPagination],
  template: `
    <ul class="list-group mb-3">
      @for (trip of trips(); track trip) {
        <li class="list-group-item">{{ trip }}</li>
      }
    </ul>
    <bs-pagination [(page)]="page" [total]="all.length" [pageSize]="size" summary />
  `,
})
export class BasicExample {
  protected readonly all = Array.from({ length: 48 }, (_, index) => `Trip ${index + 1}`);
  protected readonly size = 5;
  protected readonly page = signal(1);
  protected readonly trips = computed(() =>
    this.all.slice((this.page() - 1) * this.size, this.page() * this.size),
  );
}
