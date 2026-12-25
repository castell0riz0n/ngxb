import { Component, signal } from '@angular/core';
import { BsCombobox } from '@whiteink/ngxb/combobox';

@Component({
  selector: 'app-basic-example',
  imports: [BsCombobox],
  template: `
    <label class="form-label" for="room">Room</label>
    <bs-combobox inputId="room" placeholder="Choose a room" [options]="rooms" [(value)]="room" />
    <p class="mt-3 mb-0">{{ room() ? room() + ' it is.' : 'Nothing chosen yet.' }}</p>
  `,
})
export class BasicExample {
  protected readonly rooms = ['Single room', 'Double room', 'Family room', 'Suite'];
  protected readonly room = signal<string | null>(null);
}
