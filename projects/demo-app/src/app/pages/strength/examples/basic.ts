import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsStrength } from '@whiteink/ngxb/strength';

@Component({
  selector: 'app-basic-example',
  imports: [BsStrength, FormsModule],
  template: `
    <form>
      <!-- For password managers. -->
      <input name="username" autocomplete="username" value="ada" hidden />
      <label class="form-label" for="password">New password</label>
      <input
        class="form-control"
        id="password"
        name="password"
        type="password"
        autocomplete="new-password"
        [(ngModel)]="password"
      />
      <div class="strength" [bsStrength]="password()" #strength="bsStrength">
        <div class="strength-segment"></div>
        <div class="strength-segment"></div>
        <div class="strength-segment"></div>
        <div class="strength-segment"></div>
      </div>
      <span class="strength-text" aria-live="polite" [attr.data-bs-strength]="strength.level()">{{
        strength.message()
      }}</span>
    </form>
  `,
})
export class BasicExample {
  protected readonly password = signal('Abcdefg1');
}
