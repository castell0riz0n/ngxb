import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsCombobox } from '@whiteink/ngxb/combobox';
import { BsPopover } from '@whiteink/ngxb/popover';

@Component({
  selector: 'app-classes-example',
  imports: [BsCombobox, BsPopover, FormsModule],
  template: `
    <label for="room">Room</label>
    <bs-combobox
      class="mb-3"
      inputId="room"
      panelClass="shadow-lg border-primary"
      itemClass="fw-semibold py-3"
      [options]="['Library', 'Gym', 'Laboratory']"
      [(ngModel)]="room"
    />
    <button
      type="button"
      class="btn-outline theme-primary"
      popoverTitle="Opening times"
      bsPopover="From 8 to 17"
      placement="bottom"
      popoverClass="shadow-lg"
      headerClass="text-center"
      bodyClass="text-center fs-lg"
    >
      When is it open?
    </button>
  `,
})
export class ClassesExample {
  protected readonly room = signal('Library');
}
