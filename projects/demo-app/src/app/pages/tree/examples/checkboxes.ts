import { Component, signal } from '@angular/core';
import { BsTree } from '@whiteink/ngxb/tree';

interface Right {
  name: string;
  rights?: Right[];
}

@Component({
  selector: 'app-checkboxes-example',
  imports: [BsTree],
  template: `
    <bs-tree
      multiple
      checkboxes
      aria-label="Rights"
      [nodes]="rights"
      [nodeLabel]="name"
      [nodeValue]="name"
      [nodeChildren]="inside"
      [nodeDisabled]="isFixed"
      [expanded]="['Bookings']"
      [(value)]="chosen"
    />
    <p class="mt-3 mb-0">{{ chosen().join(', ') }}</p>
  `,
})
export class CheckboxesExample {
  protected readonly rights: Right[] = [
    { name: 'Read' },
    { name: 'Bookings', rights: [{ name: 'Change' }, { name: 'Cancel' }] },
    { name: 'Reports', rights: [{ name: 'Export' }] },
  ];
  protected readonly name = (right: Right) => right.name;
  protected readonly inside = (right: Right) => right.rights;
  protected readonly isFixed = (right: Right) => right.name === 'Read';
  protected readonly chosen = signal<readonly string[]>(['Read', 'Change']);
}
