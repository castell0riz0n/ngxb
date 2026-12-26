import { Component, inject, input, signal } from '@angular/core';
import { BsBottomSheetClose, BsBottomSheetService } from '@whiteink/ngxb/bottom-sheet';

@Component({
  selector: 'app-choose-seat',
  imports: [BsBottomSheetClose],
  template: `
    <div class="drawer-header"><h3 class="drawer-title" id="seat-title">Choose a seat</h3></div>
    <div class="drawer-body">
      @for (seat of seats(); track seat) {
        <button type="button" class="btn-outline" [bsBottomSheetClose]="seat">{{ seat }}</button>
      }
    </div>
  `,
})
class ChooseSeat {
  readonly seats = input.required<string[]>();
}

@Component({
  selector: 'app-bottom-sheet-service-example',
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="choose()">Choose a seat</button>
    <p class="form-text" role="status">Seat: {{ seat() ?? 'none' }}</p>
  `,
})
export class ServiceExample {
  private readonly sheets = inject(BsBottomSheetService);
  protected readonly seat = signal<string | null>(null);

  protected async choose(): Promise<void> {
    const { result } = this.sheets.open<ChooseSeat, string>(ChooseSeat, {
      inputs: { seats: ['12A', '12C', '14F'] },
      ariaLabelledBy: 'seat-title',
    });
    const answer = await result;
    if (answer.closed) this.seat.set(answer.value);
  }
}
