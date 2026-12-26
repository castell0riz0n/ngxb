import { Component, signal } from '@angular/core';
import { BsSplitter } from '@whiteink/ngxb/splitter';

@Component({
  selector: 'app-basic-example',
  imports: [BsSplitter],
  template: `
    <bs-splitter
      class="border rounded"
      aria-label="Width of the list"
      min="20"
      max="70"
      [(size)]="size"
    >
      <div bsSplitterStart class="p-3">
        <strong>Letters</strong>
        <ul class="mb-0">
          <li>From the harbour</li>
          <li>From the school</li>
        </ul>
      </div>
      <div class="p-3">
        <strong>From the harbour</strong>
        <p class="mb-0">The crane is repaired. The ship can come tomorrow.</p>
      </div>
    </bs-splitter>
    <p class="mt-3 mb-0">The list has {{ size().toFixed(0) }} % of the room.</p>
  `,
})
export class BasicExample {
  protected readonly size = signal(35);
}
