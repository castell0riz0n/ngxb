import { Component } from '@angular/core';
import { BsOtpInput } from '@whiteink/ngxb/otp-input';

@Component({
  selector: 'app-characters-example',
  imports: [BsOtpInput],
  template: `
    <label class="form-label" for="voucher">Voucher</label>
    <div class="otp">
      <input id="voucher" bsOtpInput length="5" characters="alphanumeric" autocomplete="off" />
    </div>
    <label class="form-label mt-3" for="pin">PIN of the room safe</label>
    <div class="otp otp-sm">
      <input id="pin" bsOtpInput length="4" mask autocomplete="off" />
    </div>
  `,
})
export class CharactersExample {}
