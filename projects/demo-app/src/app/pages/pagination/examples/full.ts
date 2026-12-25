import { Component, signal } from '@angular/core';
import { BsPagination } from '@whiteink/ngxb/pagination';

@Component({
  selector: 'app-full-example',
  imports: [BsPagination],
  template: `
    <bs-pagination
      [(page)]="page"
      [(pageSize)]="pageSize"
      [total]="1420"
      [pageSizeOptions]="[10, 25, 50, 100]"
      goToPage
      summary
    />
  `,
})
export class FullExample {
  protected readonly page = signal(12);
  protected readonly pageSize = signal(25);
}
