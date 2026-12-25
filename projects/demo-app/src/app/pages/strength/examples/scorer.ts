import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsStrength, BsStrengthLevel } from '@whiteink/ngxb/strength';

@Component({
  selector: 'app-scorer-example',
  imports: [BsStrength, FormsModule],
  template: `
    <label class="form-label" for="passphrase">Passphrase</label>
    <input
      class="form-control"
      id="passphrase"
      type="text"
      autocomplete="off"
      [(ngModel)]="passphrase"
    />
    <div class="strength-bar" [bsStrength]="passphrase()" [scorer]="countWords"></div>
  `,
})
export class ScorerExample {
  protected readonly passphrase = signal('river lantern');

  protected countWords(passphrase: string): BsStrengthLevel {
    const { length } = passphrase.trim().split(/\s+/);
    if (length < 2) return 'weak';
    if (length < 4) return 'fair';
    return length < 5 ? 'good' : 'strong';
  }
}
