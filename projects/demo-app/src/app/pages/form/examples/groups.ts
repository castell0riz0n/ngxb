import { Component, signal } from '@angular/core';
import { form, FormField, required, validate } from '@angular/forms/signals';
import { BsForm, BsFormField } from '@whiteink/ngxb/form';

@Component({
  selector: 'app-groups-example',
  imports: [BsForm, BsFormField, FormField],
  template: `
    <form class="vstack gap-3" [bsForm]="fields" (submit)="send()">
      <bs-form-field label="Bed">
        @for (bed of beds; track bed.value) {
          <label class="d-flex gap-2">
            <input type="radio" class="radio" [value]="bed.value" [formField]="fields.bed" />
            {{ bed.text }}
          </label>
        }
      </bs-form-field>
      <bs-form-field
        label="How may we reach you?"
        help="Only about this booking."
        [group]="fields.ways"
      >
        <label class="d-flex gap-2">
          <input type="checkbox" class="check" [formField]="fields.ways.email" /> E-mail
        </label>
        <label class="d-flex gap-2">
          <input type="checkbox" class="check" [formField]="fields.ways.telephone" /> Telephone
        </label>
        <label class="d-flex gap-2">
          <input type="checkbox" class="check" [formField]="fields.ways.sms" /> SMS
        </label>
      </bs-form-field>
      <div><button type="submit" class="btn-solid theme-primary">Book</button></div>
      <p class="mb-0" role="status">{{ sent() }}</p>
    </form>
  `,
})
export class GroupsExample {
  protected readonly beds = [
    { value: 'double', text: 'One double bed' },
    { value: 'twin', text: 'Two single beds' },
  ];
  protected readonly sent = signal('');
  protected readonly fields = form(
    signal({ bed: '', ways: { email: false, telephone: false, sms: false } }),
    (path) => {
      required(path.bed);
      validate(path.ways, ({ value }) =>
        Object.values(value()).some(Boolean) ? null : { kind: 'required' },
      );
    },
  );

  protected send(): void {
    if (this.fields().valid()) this.sent.set('Booked.');
  }
}
