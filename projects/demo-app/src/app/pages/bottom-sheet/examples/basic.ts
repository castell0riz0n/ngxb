import { Component, signal } from '@angular/core';
import {
  BsBottomSheetClose,
  BsBottomSheetDismiss,
  BsBottomSheetTag,
} from '@whiteink/ngxb/bottom-sheet';

@Component({
  selector: 'app-basic-example',
  imports: [BsBottomSheetClose, BsBottomSheetDismiss, BsBottomSheetTag],
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="open.set(true)">Ticket</button>
    <p class="form-text" role="status">{{ answer() }}</p>

    <bs-bottom-sheet
      aria-labelledby="basic-title"
      [(open)]="open"
      (closed)="answer.set($event)"
      (dismissed)="answer.set('Dismissed: ' + ($event ?? 'button'))"
    >
      <div class="drawer-header">
        <h3 class="drawer-title" id="basic-title">Your ticket</h3>
        <button type="button" class="btn-close" aria-label="Close" bsBottomSheetDismiss></button>
      </div>
      <div class="drawer-body">Seat 12A, coach 4. The train leaves at 09:40.</div>
      <div class="drawer-footer">
        <button type="button" class="btn-solid theme-primary" [bsBottomSheetClose]="'Saved'">
          Save it
        </button>
      </div>
    </bs-bottom-sheet>
  `,
})
export class BasicExample {
  protected readonly open = signal(false);
  protected readonly answer = signal('Nothing chosen yet');
}
