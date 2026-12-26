import { Component, signal } from '@angular/core';
import { BsButton } from '@whiteink/ngxb/button';
import { Observable, timer } from 'rxjs';
import { map } from 'rxjs/operators';

@Component({
  selector: 'app-action-example',
  imports: [BsButton],
  template: `
    <div class="d-flex flex-wrap gap-2">
      <button
        class="btn-solid theme-primary"
        bsButton
        busyText="Saving…"
        [action]="save"
        (actionSuccess)="last.set('Saved as ' + $event)"
      >
        Save
      </button>
      <button
        class="btn-outline theme-danger"
        bsButton
        [action]="send"
        (actionError)="fail($event)"
      >
        Send, which fails
      </button>
    </div>
    <p class="mt-3 mb-0">{{ last() }}</p>
  `,
})
export class ActionExample {
  protected readonly last = signal('Nothing has happened yet.');

  protected fail(error: unknown): void {
    this.last.set(`Not sent: ${error instanceof Error ? error.message : error}`);
  }

  /** A promise, such as that of `fetch`. */
  protected readonly save = () =>
    new Promise<string>((resolve) => setTimeout(() => resolve('trip 2041'), 1500));

  /** An observable, such as that of `HttpClient`. */
  protected readonly send = (): Observable<never> =>
    timer(1000).pipe(
      map(() => {
        throw new Error('there is no network.');
      }),
    );
}
