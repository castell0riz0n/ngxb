import { Component, inject } from '@angular/core';
import { BsNumberFormatService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-number-format-example',
  template: `
    <div class="table-responsive" role="region" aria-label="Numbers by locale" tabindex="0">
      <table class="table mb-0">
        <thead>
          <tr>
            <th scope="col">Locale</th>
            <th scope="col">Number</th>
            <th scope="col">Money</th>
            <th scope="col">Short</th>
            <th scope="col">Size</th>
          </tr>
        </thead>
        <tbody>
          @for (locale of locales; track locale) {
            <tr>
              <td>{{ locale }}</td>
              <td>
                <bdi>{{ numbers.formatNumber(1234567.89, { locale }) }}</bdi>
              </td>
              <td>
                <bdi>{{ numbers.formatCurrency(1250, 'EUR', { locale }) }}</bdi>
              </td>
              <td>
                <bdi>{{ numbers.formatCompact(1234567, { locale }) }}</bdi>
              </td>
              <td>
                <bdi>{{ numbers.formatBytes(1536, { locale }) }}</bdi>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    <p class="mt-3 mb-0">
      AB-2026 with other digits: <bdi>{{ numbers.convertDigits('AB-2026', 'arabext') }}</bdi>
    </p>
  `,
})
export class NumberFormatExample {
  protected readonly numbers = inject(BsNumberFormatService);
  protected readonly locales = ['en', 'de', 'fa', 'ar-EG', 'he'];
}
