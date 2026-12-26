import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BsRating } from '@whiteink/ngxb/rating';

@Component({
  selector: 'app-rating-basic-example',
  imports: [BsRating, ReactiveFormsModule],
  template: `
    <div class="form-label" id="rating-stay">How was your stay?</div>
    <bs-rating class="fs-lg" aria-labelledby="rating-stay" [formControl]="stay" />
    <p class="fg-2 mt-2 mb-0">
      {{ stay.valid ? stay.value + ' of 5' : 'Nothing chosen yet' }}
    </p>
  `,
})
export class BasicExample {
  protected readonly stay = new FormControl<number | null>(null, Validators.required);
}
