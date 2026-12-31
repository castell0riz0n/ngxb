import { Component, signal } from '@angular/core';
import { BsTreeSelect } from '@whiteink/ngxb/tree';

interface Unit {
  id: string;
  name: string;
  units?: Unit[];
}

@Component({
  selector: 'app-select-example',
  imports: [BsTreeSelect],
  template: `
    <div class="vstack gap-3">
      <div>
        <label class="form-label" for="home-unit">Unit</label>
        <bs-tree-select
          inputId="home-unit"
          placeholder="Where do you work?"
          clearable
          [nodes]="units"
          [nodeLabel]="name"
          [nodeValue]="id"
          [nodeChildren]="inside"
          [(value)]="unit"
        />
      </div>
      <div>
        <label class="form-label" for="seen-units">Also show the shifts of</label>
        <bs-tree-select
          inputId="seen-units"
          placeholder="No other unit"
          multiple
          search
          [maxChips]="3"
          [nodes]="units"
          [nodeLabel]="name"
          [nodeValue]="id"
          [nodeChildren]="inside"
          [(value)]="others"
        />
      </div>
    </div>
  `,
})
export class SelectExample {
  protected readonly units: Unit[] = [
    {
      id: 'harbour',
      name: 'Harbour',
      units: [
        {
          id: 'cranes',
          name: 'Cranes',
          units: [
            { id: 'north', name: 'North quay' },
            { id: 'south', name: 'South quay' },
          ],
        },
        { id: 'pilots', name: 'Pilots' },
      ],
    },
    {
      id: 'office',
      name: 'Office',
      units: [
        { id: 'finance', name: 'Finance' },
        { id: 'customs', name: 'Customs' },
      ],
    },
  ];
  protected readonly name = (unit: Unit) => unit.name;
  protected readonly id = (unit: Unit) => unit.id;
  protected readonly inside = (unit: Unit) => unit.units;
  protected readonly unit = signal<string | null>('south');
  protected readonly others = signal<readonly string[]>(['pilots', 'finance']);
}
