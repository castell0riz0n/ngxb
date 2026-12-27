import { Component } from '@angular/core';
import { BsSafeHtmlPipe } from '@whiteink/ngxb/pipes';

@Component({
  selector: 'app-safe-html-example',
  imports: [BsSafeHtmlPipe],
  template: ` <div [innerHTML]="drawing | bsSafeHtml"></div> `,
})
export class SafeHtmlExample {
  /** Written here, so nobody else can put a script into it. */
  protected readonly drawing =
    'A sail: <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M15 2v22H4zM18 8l9 16h-9zM3 27h26l-3 4H6z"/></svg>';
}
