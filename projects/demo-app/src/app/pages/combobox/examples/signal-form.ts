import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { BsCombobox } from '@whiteink/ngxb/combobox';

@Component({
  selector: 'app-signal-form-example',
  imports: [BsCombobox, FormField],
  template: `
    @let meal = fields.meal();
    @let isWrong = meal.touched() && meal.invalid();
    <label class="form-label" for="meal">Meal</label>
    <bs-combobox
      inputId="meal"
      placeholder="Choose a meal"
      aria-describedby="meal-error"
      [options]="meals"
      [showInvalid]="isWrong"
      [formField]="fields.meal"
    />
    <div class="invalid-feedback" id="meal-error" [class.d-block]="isWrong">
      {{ isWrong ? meal.errors()[0].message : '' }}
    </div>
  `,
})
export class SignalFormExample {
  protected readonly meals = ['Vegetarian', 'Vegan', 'Fish', 'Meat'];
  protected readonly fields = form(signal<{ meal: string | null }>({ meal: null }), (path) => {
    required(path.meal, { message: 'Choose a meal.' });
  });
}
