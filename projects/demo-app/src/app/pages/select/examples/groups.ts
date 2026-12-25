import { Component, signal } from '@angular/core';
import { BsSelect } from '@whiteink/ngxb/select';

interface Airport {
  code: string;
  city: string;
  country: string;
}

@Component({
  selector: 'app-groups-example',
  imports: [BsSelect],
  template: `
    <label class="form-label" for="airport">From</label>
    <bs-select
      inputId="airport"
      search
      placeholder="Choose an airport"
      [options]="airports"
      [optionLabel]="getCity"
      [optionValue]="getCode"
      [groupBy]="getCountry"
      [(value)]="from"
    />
    <p class="mt-3 mb-0">Value: {{ from() ?? 'null' }}</p>
  `,
})
export class GroupsExample {
  protected readonly airports: Airport[] = [
    { code: 'BER', city: 'Berlin', country: 'Germany' },
    { code: 'HAM', city: 'Hamburg', country: 'Germany' },
    { code: 'MUC', city: 'Munich', country: 'Germany' },
    { code: 'IKA', city: 'Tehran', country: 'Iran' },
    { code: 'SYZ', city: 'Shiraz', country: 'Iran' },
    { code: 'TBZ', city: 'Tabriz', country: 'Iran' },
  ];
  protected readonly from = signal<string | null>(null);

  protected readonly getCity = (airport: Airport) => airport.city;
  protected readonly getCode = (airport: Airport) => airport.code;
  protected readonly getCountry = (airport: Airport) => airport.country;
}
