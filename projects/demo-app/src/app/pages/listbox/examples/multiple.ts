import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BsListbox, BsListboxOption } from '@whiteink/ngxb/listbox';

@Component({
  selector: 'app-multiple-example',
  imports: [BsListbox, BsListboxOption, ReactiveFormsModule],
  template: `
    <div bsListbox multi aria-label="Extras" [formControl]="extras">
      @for (extra of options; track extra.id) {
        <div [bsListboxOption]="extra.id">{{ extra.name }}</div>
      }
    </div>
    <p class="mt-3 mb-0">Value of the form control: {{ extras.value.join(', ') || 'empty' }}</p>
  `,
})
export class MultipleExample {
  protected readonly options = [
    { id: 'bike', name: 'Bicycle' },
    { id: 'dog', name: 'Dog' },
    { id: 'meal', name: 'Meal' },
    { id: 'wifi', name: 'Fast internet' },
  ];
  protected readonly extras = new FormControl(['bike'], { nonNullable: true });
}
