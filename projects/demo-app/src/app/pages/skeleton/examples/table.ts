import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsSkeletonRow } from '@whiteink/ngxb/skeleton';

@Component({
  selector: 'app-skeleton-table-example',
  imports: [BsSkeletonRow, FormsModule],
  template: `
    <label class="d-flex gap-2 mb-4">
      <input name="isLoading" type="checkbox" class="check" [(ngModel)]="isLoading" />
      Loading
    </label>
    <table class="table" [attr.aria-busy]="isLoading()">
      <thead>
        <tr>
          <th scope="col">City</th>
          <th scope="col">Nights</th>
          <th scope="col">Price</th>
        </tr>
      </thead>
      <tbody>
        @if (isLoading()) {
          <tr bsSkeletonRow columns="3"></tr>
          <tr bsSkeletonRow columns="3"></tr>
        } @else {
          <tr>
            <td>Shiraz</td>
            <td>3</td>
            <td>€210</td>
          </tr>
          <tr>
            <td>Lisbon</td>
            <td>7</td>
            <td>€640</td>
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class TableExample {
  protected readonly isLoading = signal(true);
}
