import { Component, signal } from '@angular/core';
import {
  BsCurrencyPipe,
  BsDigitsPipe,
  BsFileSizePipe,
  BsNumberFormatPipe,
} from '@whiteink/ngxb/pipes';

@Component({
  selector: 'app-numbers-example',
  imports: [BsCurrencyPipe, BsDigitsPipe, BsFileSizePipe, BsNumberFormatPipe],
  template: `
    <label class="form-label" for="numbers-value">Number</label>
    <input
      class="form-control mb-3"
      type="number"
      id="numbers-value"
      [value]="value()"
      (input)="value.set($any($event.target).valueAsNumber || 0)"
    />
    <table class="table font-tabular-nums mb-0">
      <tbody>
        <tr>
          <th scope="row">bsNumber</th>
          <td>{{ value() | bsNumber }}</td>
          <td>{{ value() | bsNumber: { notation: 'compact' } }}</td>
        </tr>
        <tr>
          <th scope="row">bsCurrency</th>
          <td>{{ value() | bsCurrency: 'EUR' }}</td>
          <td>
            <bdi>{{ value() | bsCurrency: 'IRR' : { locale: 'fa' } }}</bdi>
          </td>
        </tr>
        <tr>
          <th scope="row">bsFileSize</th>
          <td>{{ value() | bsFileSize }}</td>
          <td>{{ value() | bsFileSize: { base: 1000 } }}</td>
        </tr>
        <tr>
          <th scope="row">bsDigits</th>
          <td>{{ value() | bsDigits: 'arabext' }}</td>
          <td>{{ value() | bsDigits: 'arab' }}</td>
        </tr>
      </tbody>
    </table>
  `,
})
export class NumbersExample {
  protected readonly value = signal(2_516_582);
}
