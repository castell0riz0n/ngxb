import { Component, signal } from '@angular/core';
import { BsAutocomplete, BsHighlight, BsOption } from '@whiteink/ngxb/autocomplete';

interface Station {
  name: string;
  lines: string;
}

@Component({
  selector: 'app-template-example',
  imports: [BsAutocomplete, BsHighlight, BsOption],
  template: `
    <label class="form-label" for="stop">Stop</label>
    <bs-autocomplete inputId="stop" [options]="stations" [optionLabel]="getName" [(value)]="stop">
      <ng-template [bsOption]="stations" let-station let-query="query">
        <span class="menu-item-content">
          <span [bsHighlight]="station.name" [query]="query"></span>
          <span class="menu-item-description">{{ station.lines }}</span>
        </span>
      </ng-template>
    </bs-autocomplete>
  `,
})
export class TemplateExample {
  protected readonly stations: Station[] = [
    { name: 'Central Station', lines: 'Lines 1, 2 and 4' },
    { name: 'City Park', lines: 'Line 2' },
    { name: 'Old Bridge', lines: 'Lines 3 and 4' },
    { name: 'University', lines: 'Line 1' },
  ];
  protected readonly stop = signal('');
  protected readonly getName = (station: Station) => station.name;
}
