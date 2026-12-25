import { Component, signal } from '@angular/core';
import { BsTree } from '@whiteink/ngxb/tree';

interface Place {
  name: string;
  places?: Place[];
}

@Component({
  selector: 'app-basic-example',
  imports: [BsTree],
  template: `
    <bs-tree
      aria-label="Places"
      [nodes]="places"
      [nodeLabel]="name"
      [nodeValue]="name"
      [nodeChildren]="inside"
      [(value)]="chosen"
      [(expanded)]="open"
    />
    <p class="mt-3 mb-0">{{ chosen()[0] ?? 'No place chosen' }}</p>
  `,
})
export class BasicExample {
  protected readonly places: Place[] = [
    {
      name: 'North',
      places: [{ name: 'Rasht' }, { name: 'Sari', places: [{ name: 'Old town' }] }],
    },
    { name: 'South', places: [{ name: 'Shiraz' }, { name: 'Bushehr' }] },
    { name: 'Tehran' },
  ];
  protected readonly name = (place: Place) => place.name;
  protected readonly inside = (place: Place) => place.places;
  protected readonly chosen = signal<readonly string[]>([]);
  protected readonly open = signal<readonly string[]>(['North']);
}
