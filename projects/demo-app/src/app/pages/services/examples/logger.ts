import { Component, DestroyRef, inject, signal } from '@angular/core';
import { BsLoggerService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-logger-example',
  template: `
    <div class="d-flex flex-wrap gap-3">
      <button type="button" class="btn-outline theme-secondary" (click)="log.info('Loaded', 24)">
        Info
      </button>
      <button type="button" class="btn-outline theme-warning" (click)="log.warn('Slow answer')">
        Warning
      </button>
      <button type="button" class="btn-outline theme-danger" (click)="log.error('No answer')">
        Error
      </button>
    </div>
    <ul class="mt-3 mb-0" aria-live="polite">
      @for (line of lines(); track $index) {
        <li>{{ line }}</li>
      } @empty {
        <li>Nothing yet</li>
      }
    </ul>
  `,
})
export class LoggerExample {
  private readonly logger = inject(BsLoggerService);
  protected readonly log = this.logger.scope('Orders');
  protected readonly lines = signal<string[]>([]);

  constructor() {
    const end = this.logger.addSink(({ level, scope, message }) =>
      this.lines.update((lines) => [...lines, `${level}, ${scope}: ${message}`].slice(-4)),
    );
    inject(DestroyRef).onDestroy(end);
  }
}
