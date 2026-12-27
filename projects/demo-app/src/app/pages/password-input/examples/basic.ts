import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  BsPasswordInput,
  BsPasswordRule,
  BsPasswordRules,
  BsPasswordToggle,
} from '@whiteink/ngxb/password-input';
import { BsStrength } from '@whiteink/ngxb/strength';

@Component({
  selector: 'app-basic-example',
  imports: [BsPasswordInput, BsPasswordRules, BsPasswordToggle, BsStrength, FormsModule],
  template: `
    <form>
      <!-- For password managers. -->
      <input name="username" autocomplete="username" value="ada" hidden />
      <label class="form-label" for="password">New password</label>
      <div class="form-control form-adorn">
        <input
          id="password"
          name="password"
          class="form-ghost"
          autocomplete="new-password"
          aria-describedby="rules"
          bsPasswordInput
          #field="bsPasswordInput"
          [(ngModel)]="password"
        />
        <button class="btn-icon" [bsPasswordToggle]="field">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path d="M1 8s2.5-4.5 7-4.5S15 8 15 8s-2.5 4.5-7 4.5S1 8 1 8Z" />
            <circle cx="8" cy="8" r="2" />
            @if (field.visible()) {
              <path d="M2 14 14 2" />
            }
          </svg>
        </button>
      </div>
      <div class="strength-bar mt-2" [bsStrength]="password()"></div>
      <bs-password-rules id="rules" class="mt-3" [password]="password()" [rules]="rules" />
    </form>
  `,
})
export class BasicExample {
  protected readonly password = signal('');
  protected readonly rules: BsPasswordRule[] = [
    { label: 'At least 12 characters', test: (password) => password.length >= 12 },
    { label: 'A digit', test: (password) => /\p{Nd}/u.test(password) },
    {
      label: 'Not the name of this library',
      test: (password) => !!password && !/ngxb/i.test(password),
    },
  ];
}
