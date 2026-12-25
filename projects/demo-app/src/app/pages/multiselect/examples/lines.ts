import { Component } from '@angular/core';
import { BsMultiselect } from '@whiteink/ngxb/multiselect';

@Component({
  selector: 'app-lines-example',
  imports: [BsMultiselect],
  template: `
    @for (dir of ['ltr', 'rtl']; track dir) {
      <div class="vstack gap-3 mb-6" [dir]="dir">
        @for (count of [0, 1, 12]; track count) {
          <bs-multiselect
            clearable
            placeholder="Choose stations"
            [aria-label]="count + ' stations, ' + dir"
            [options]="stations"
            [value]="stations.slice(0, count)"
          />
        }
      </div>
    }
  `,
})
export class LinesExample {
  protected readonly stations = [
    'Berlin',
    'Hamburg',
    'Tehran',
    'Isfahan',
    'Yazd',
    'Mashhad',
    'Munich',
    'Cologne',
    'Shiraz',
    'Tabriz',
    'Leipzig',
    'Dresden',
  ];
}
