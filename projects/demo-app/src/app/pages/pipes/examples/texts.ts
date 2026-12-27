import { Component, signal } from '@angular/core';
import { BsInitialsPipe, BsMaskPipe, BsTruncatePipe } from '@whiteink/ngxb/pipes';

@Component({
  selector: 'app-texts-example',
  imports: [BsInitialsPipe, BsMaskPipe, BsTruncatePipe],
  template: `
    <label class="form-label" for="texts-length">Characters: {{ length() }}</label>
    <input
      class="form-range mb-3"
      type="range"
      id="texts-length"
      min="5"
      max="70"
      [value]="length()"
      (input)="length.set($any($event.target).valueAsNumber)"
    />
    <table class="table mb-0">
      <tbody>
        <tr>
          <th scope="row">bsTruncate</th>
          <td>{{ text | bsTruncate: length() }}</td>
        </tr>
        <tr>
          <th scope="row">between words</th>
          <td>{{ text | bsTruncate: length() : { by: 'word' } }}</td>
        </tr>
        <tr>
          <th scope="row">bsInitials</th>
          <td>{{ 'Ada Lovelace' | bsInitials }}, {{ 'سارا احمدی' | bsInitials }}</td>
        </tr>
        <tr>
          <th scope="row">bsMask</th>
          <td>
            {{ '1234567890' | bsMask: '(000) 000-0000' }},
            {{ 'DE89370400440532013000' | bsMask: 'AA00 0000 0000 0000 0000 00' }}
          </td>
        </tr>
      </tbody>
    </table>
  `,
})
export class TextsExample {
  protected readonly text = 'The ferry to the islands leaves at nine, in summer also at noon.';
  protected readonly length = signal(26);
}
