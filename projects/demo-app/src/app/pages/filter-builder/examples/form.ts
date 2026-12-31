import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { BsFilterBuilder, BsFilterField, BsFilterGroup } from '@whiteink/ngxb/filter-builder';
import { BsForm, BsFormField } from '@whiteink/ngxb/form';

@Component({
  selector: 'app-form-example',
  imports: [BsFilterBuilder, BsForm, BsFormField, JsonPipe, ReactiveFormsModule],
  template: `
    <form class="vstack gap-3" bsForm [formGroup]="form" (ngSubmit)="save()">
      <bs-form-field
        label="Tell me about guests who"
        [messages]="{ bsFilterIncomplete: 'Fill in every rule, or remove it.' }"
      >
        <bs-filter-builder maxDepth="1" formControlName="filter" [fields]="fields" />
      </bs-form-field>
      <div><button class="btn-solid theme-primary">Save</button></div>
    </form>
    @if (saved(); as filter) {
      <pre class="mt-3 mb-0" tabindex="0" aria-label="What is sent">{{ filter | json }}</pre>
    }
  `,
})
export class FormExample {
  protected readonly fields: BsFilterField[] = [
    { name: 'nights', label: 'Nights', type: 'number', operators: ['gte', 'lte', 'between'] },
    { name: 'breakfast', label: 'Breakfast', type: 'boolean', operators: ['eq'] },
    { name: 'note', label: 'Note', type: 'text' },
  ];
  protected readonly form = new FormGroup({
    filter: new FormControl<BsFilterGroup>(
      { logic: 'and', rules: [{ field: 'nights', op: 'gte', value: null }] },
      { nonNullable: true },
    ),
  });
  protected readonly saved = signal<BsFilterGroup | null>(null);

  protected save(): void {
    if (this.form.valid) this.saved.set(this.form.getRawValue().filter);
  }
}
