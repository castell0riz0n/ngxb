import { Component } from '@angular/core';
import { BsToolbar, BsToolbarGroup, BsToolbarWidget } from '@whiteink/ngxb/toolbar';

@Component({
  selector: 'app-vertical-example',
  imports: [BsToolbar, BsToolbarGroup, BsToolbarWidget],
  template: `
    <div bsToolbar orientation="vertical" aria-label="Map">
      <div bsToolbarGroup aria-label="Zoom">
        <button class="btn-outline theme-secondary" bsToolbarWidget>Closer</button>
        <button class="btn-outline theme-secondary" bsToolbarWidget>Further</button>
      </div>
      <button class="btn-outline theme-secondary" bsToolbarWidget>My place</button>
    </div>
  `,
})
export class VerticalExample {}
