import { Component } from '@angular/core';
import { BsCountdown } from '@whiteink/ngxb/countdown';

@Component({
  selector: 'app-basic-example',
  imports: [BsCountdown],
  template: `
    <bs-countdown
      #countdown="bsCountdown"
      class="fs-2xl mb-3"
      aria-label="Until the kettle boils"
      persistKey="demo-kettle"
      [duration]="{ minutes: 5 }"
      [autoStart]="false"
      [thresholds]="{ warning: '50%', danger: '10%' }"
    />
    <div class="d-flex flex-wrap gap-2">
      @if (countdown.status() === 'running') {
        <button type="button" class="btn-solid theme-primary" (click)="countdown.pause()">
          Pause
        </button>
      } @else {
        <button type="button" class="btn-solid theme-primary" (click)="countdown.start()">
          {{ countdown.status() === 'paused' ? 'Resume' : 'Start' }}
        </button>
      }
      <button type="button" class="btn-outline theme-secondary" (click)="countdown.reset()">
        Reset
      </button>
      <button type="button" class="btn-outline theme-secondary" (click)="countdown.stop()">
        Stop
      </button>
    </div>
    <p class="mt-3 mb-0">It is {{ countdown.status() }}.</p>
  `,
})
export class BasicExample {}
