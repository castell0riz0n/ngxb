import { Component } from '@angular/core';
import { BsSplitter } from '@whiteink/ngxb/splitter';

@Component({
  selector: 'app-nested-example',
  imports: [BsSplitter],
  template: `
    <bs-splitter class="border rounded" style="block-size: 18rem" aria-label="Width of the files">
      <div bsSplitterStart class="p-3">Files</div>
      <bs-splitter
        orientation="vertical"
        style="block-size: 100%"
        aria-label="Height of the text"
        [size]="65"
      >
        <div bsSplitterStart class="p-3">Text</div>
        <div class="p-3">Messages</div>
      </bs-splitter>
    </bs-splitter>
  `,
})
export class NestedExample {}
