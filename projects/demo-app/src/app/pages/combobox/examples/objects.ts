import { Component, signal } from '@angular/core';
import { BsCombobox } from '@whiteink/ngxb/combobox';

interface City {
  id: number;
  name: string;
  isClosed?: boolean;
}

@Component({
  selector: 'app-objects-example',
  imports: [BsCombobox],
  template: `
    <label class="form-label" for="city">City</label>
    <bs-combobox
      inputId="city"
      search
      placeholder="Type a name"
      [options]="cities"
      [optionLabel]="getName"
      [optionValue]="getId"
      [optionDisabled]="isClosed"
      [(value)]="city"
    />
    <p class="mt-3 mb-0">Value: {{ city() ?? 'null' }}</p>
  `,
})
export class ObjectsExample {
  protected readonly cities: City[] = [
    { id: 1, name: 'Isfahan' },
    { id: 2, name: 'Kerman' },
    { id: 3, name: 'Rasht', isClosed: true },
    { id: 4, name: 'Shiraz' },
    { id: 5, name: 'تبریز' },
    { id: 6, name: 'Yazd' },
  ];
  protected readonly city = signal<number | null>(4);

  protected getName(city: City): string {
    return city.name;
  }

  protected getId(city: City): number {
    return city.id;
  }

  protected isClosed(city: City): boolean {
    return !!city.isClosed;
  }
}
