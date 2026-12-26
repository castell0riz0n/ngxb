import { Component } from '@angular/core';
import { BsCountdown, BsCountdownContent } from '@whiteink/ngxb/countdown';

@Component({
  selector: 'app-template-example',
  imports: [BsCountdown, BsCountdownContent],
  template: `
    <bs-countdown [duration]="{ hours: 2, minutes: 5 }">
      <ng-template
        bsCountdownContent
        let-hours="hours"
        let-minutes="minutes"
        let-status="status"
        let-formatted="formatted"
      >
        @if (status === 'completed') {
          The sale is over.
        } @else {
          The sale ends in <strong>{{ hours }} hours and {{ minutes }} minutes</strong> ({{
            formatted
          }}).
        }
      </ng-template>
    </bs-countdown>
  `,
})
export class TemplateExample {}
