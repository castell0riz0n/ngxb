import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsCountdown, BsCountdownLayout } from '@whiteink/ngxb/countdown';

@Component({
  selector: 'app-looks-example',
  imports: [BsCountdown, FormsModule],
  template: `
    <div class="d-flex flex-wrap gap-3 mb-3">
      <label>
        Layout
        <select name="layout" class="form-control" [(ngModel)]="layout">
          @for (value of layouts; track value) {
            <option>{{ value }}</option>
          }
        </select>
      </label>
      <label>
        Format
        <select name="format" class="form-control" [(ngModel)]="format">
          @for (value of formats; track value) {
            <option>{{ value }}</option>
          }
        </select>
      </label>
      <label>
        Digits
        <select name="locale" class="form-control" [(ngModel)]="locale">
          <option value="en-US">0123</option>
          <option value="fa-IR">۰۱۲۳</option>
          <option value="ar-EG">٠١٢٣</option>
        </select>
      </label>
    </div>
    <bs-countdown
      #countdown="bsCountdown"
      class="mb-3"
      aria-label="Until the bell rings"
      [duration]="30_000"
      [thresholds]="[15_000, 5_000]"
      [layout]="layout()"
      [format]="format()"
      [locale]="locale()"
      [interval]="format() === 'mm:ss.S' ? 100 : 1000"
      (started)="write('started')"
      (thresholdReached)="
        write($event.threshold.level + ' at ' + $event.threshold.at / 1000 + ' s')
      "
      (finished)="write('finished')"
    />
    <div>
      <button type="button" class="btn-outline theme-primary" (click)="again(countdown)">
        Again
      </button>
    </div>
    <ol class="mt-3 mb-0">
      @for (line of log(); track $index) {
        <li>{{ line }}</li>
      }
    </ol>
  `,
})
export class LooksExample {
  protected readonly layouts: BsCountdownLayout[] = ['ring', 'cards', 'bar', 'inline'];
  protected readonly formats = ['auto', 'DD:HH:mm:ss', 'mm:ss.S', 'compact'];

  protected readonly layout = signal<BsCountdownLayout>('ring');
  protected readonly format = signal('auto');
  protected readonly locale = signal('en-US');
  protected readonly log = signal<string[]>([]);

  protected write(line: string): void {
    this.log.update((log) => [...log, line]);
  }

  protected again(countdown: BsCountdown): void {
    this.log.set([]);
    countdown.stop();
    countdown.start();
  }
}
