import { Component, signal } from '@angular/core';
import { BsCombobox, BsOption } from '@whiteink/ngxb/combobox';

@Component({
  selector: 'app-template-example',
  imports: [BsCombobox, BsOption],
  template: `
    <label class="form-label" for="flight">Flight</label>
    <bs-combobox inputId="flight" [options]="flights" [optionLabel]="getName" [(value)]="flight">
      <ng-template [bsOption]="flights" let-item>
        <span class="menu-item-content">
          {{ getName(item) }}
          <span class="menu-item-description">{{ item.time }}</span>
        </span>
      </ng-template>
    </bs-combobox>
  `,
})
export class TemplateExample {
  protected readonly flights = [
    { name: 'Morning', time: '07:40 to 09:05' },
    { name: 'Noon', time: '12:10 to 13:35' },
    { name: 'Evening', time: '19:25 to 20:50' },
  ];
  protected readonly flight = signal(this.flights[0]);
  protected readonly getName = (flight: { name: string }) => flight.name;
}
