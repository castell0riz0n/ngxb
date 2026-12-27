import { Component, inject, signal } from '@angular/core';
import { BsClipboardService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-clipboard-example',
  template: `
    <div class="d-flex flex-wrap align-items-center gap-3">
      <button
        type="button"
        class="btn-solid theme-primary"
        (click)="clipboard.writeText('DE89 3704')"
      >
        {{ clipboard.isCopied() ? 'Copied' : 'Copy DE89 3704' }}
      </button>
      <button type="button" class="btn-outline theme-secondary" (click)="paste()">
        Read what is copied
      </button>
    </div>
    <p class="mt-3 mb-0" role="status">{{ answer() }}</p>
  `,
})
export class ClipboardExample {
  protected readonly clipboard = inject(BsClipboardService);
  protected readonly answer = signal('');

  protected async paste(): Promise<void> {
    const { ok, text } = await this.clipboard.readText();
    this.answer.set(ok ? `There is: ${text}` : 'The browser did not allow it.');
  }
}
