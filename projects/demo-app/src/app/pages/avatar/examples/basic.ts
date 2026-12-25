import { Component } from '@angular/core';
import { BsAvatar } from '@whiteink/ngxb/avatar';

@Component({
  selector: 'app-basic-example',
  imports: [BsAvatar],
  template: `
    <div class="d-flex align-items-center gap-3">
      <bs-avatar name="Mina Karimi" size="xl" status="online" [src]="picture" />
      <bs-avatar name="Jonas Weber" size="lg" status="busy" class="theme-primary" />
      <bs-avatar name="سارا احمدی" status="away" />
      <bs-avatar name="No picture" size="sm" src="missing.png" />
    </div>
  `,
})
export class BasicExample {
  protected readonly picture =
    'data:image/svg+xml,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#8fb8a8" d="M0 0h64v64H0z"/><circle cx="32" cy="25" r="12" fill="#2f4f46"/><path fill="#2f4f46" d="M8 64a24 24 0 0 1 48 0z"/></svg>`,
    );
}
