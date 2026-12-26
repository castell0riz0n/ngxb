import { Component, inject, input, signal } from '@angular/core';
import { BsDrawerClose, BsDrawerDismiss, BsDrawerService } from '@whiteink/ngxb/drawer';

@Component({
  selector: 'app-choose-seat',
  imports: [BsDrawerClose, BsDrawerDismiss],
  template: `
    <div class="drawer-header">
      <h3 class="drawer-title" id="seat-title">Choose a seat</h3>
      <button type="button" class="btn-close" aria-label="Close" bsDrawerDismiss></button>
    </div>
    <div class="drawer-body">
      @for (seat of seats(); track seat) {
        <button type="button" class="btn-outline theme-secondary" [bsDrawerClose]="seat">
          {{ seat }}
        </button>
      }
    </div>
  `,
})
class ChooseSeat {
  readonly seats = input.required<string[]>();
}

@Component({
  selector: 'app-drawer-service-example',
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="choose()">Choose a seat</button>
    <p class="form-text" role="status">Seat: {{ seat() ?? 'none' }}</p>
  `,
})
export class ServiceExample {
  private readonly drawers = inject(BsDrawerService);
  protected readonly seat = signal<string | null>(null);

  protected async choose(): Promise<void> {
    const { result } = this.drawers.open<ChooseSeat, string>(ChooseSeat, {
      inputs: { seats: ['12A', '12C', '14F'] },
      placement: 'end',
      ariaLabelledBy: 'seat-title',
    });
    const answer = await result;
    if (answer.closed) this.seat.set(answer.value);
  }
}
