import { Component, inject, input, signal } from '@angular/core';
import { BsActiveDialog, BsDialogDismiss, BsDialogService } from '@whiteink/ngxb/dialog';

@Component({
  selector: 'app-rename-trip',
  imports: [BsDialogDismiss],
  template: `
    <div class="dialog-header">
      <h3 class="dialog-title" id="rename-title">Rename trip</h3>
      <button type="button" class="btn-close" aria-label="Close" bsDialogDismiss></button>
    </div>
    <div class="dialog-body">
      <label class="form-label" for="rename-name">Name</label>
      <input
        class="form-control"
        id="rename-name"
        autofocus
        #name
        [value]="current()"
        (keydown.enter)="dialog.close(name.value)"
      />
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-primary" (click)="dialog.close(name.value)">
        Rename
      </button>
    </div>
  `,
})
class RenameTrip {
  readonly current = input.required<string>();
  protected readonly dialog = inject<BsActiveDialog<string>>(BsActiveDialog);
}

@Component({
  selector: 'app-dialog-service-example',
  template: `
    <p>
      Trip: <strong>{{ trip() }}</strong>
    </p>
    <button type="button" class="btn-solid theme-primary" (click)="rename()">Rename</button>
  `,
})
export class ServiceExample {
  private readonly dialogs = inject(BsDialogService);
  protected readonly trip = signal('Isfahan in spring');

  protected async rename(): Promise<void> {
    const { result } = this.dialogs.open<RenameTrip, string>(RenameTrip, {
      inputs: { current: this.trip() },
      ariaLabelledBy: 'rename-title',
    });
    const answer = await result;
    if (answer.closed) this.trip.set(answer.value);
  }
}
