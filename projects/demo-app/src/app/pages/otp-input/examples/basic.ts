import { Component, signal } from '@angular/core';
import { BsOtpInput } from '@whiteink/ngxb/otp-input';

@Component({
  selector: 'app-basic-example',
  imports: [BsOtpInput],
  template: `
    <label class="form-label" for="code">Code from the message</label>
    <div class="otp otp-connected" [class.is-invalid]="isWrong()">
      <input
        id="code"
        bsOtpInput
        maxlength="6"
        [groups]="[3]"
        aria-describedby="code-help"
        [attr.aria-invalid]="isWrong()"
        [(value)]="code"
        (completed)="check($event)"
      />
    </div>
    <p id="code-help" class="form-text mb-0" aria-live="polite">{{ answer() }}</p>
  `,
})
export class BasicExample {
  protected readonly code = signal('');
  protected readonly isWrong = signal(false);
  protected readonly answer = signal('The code of this example is 123456.');

  protected check(code: string): void {
    this.isWrong.set(code !== '123456');
    if (!this.isWrong()) {
      this.answer.set('That is the code.');
      return;
    }
    this.answer.set('That is not the code. Try again.');
    this.code.set('');
  }
}
