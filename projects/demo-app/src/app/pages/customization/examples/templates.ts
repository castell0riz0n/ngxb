import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsCombobox, BsOption } from '@whiteink/ngxb/combobox';
import { BsCountdown, BsCountdownContent } from '@whiteink/ngxb/countdown';

interface Room {
  name: string;
  seats: number;
}

@Component({
  selector: 'app-templates-example',
  imports: [BsCombobox, BsOption, BsCountdown, BsCountdownContent, FormsModule],
  template: `
    <label for="hall">Hall</label>
    <bs-combobox
      class="mb-3"
      inputId="hall"
      [optionLabel]="name"
      [options]="rooms"
      [(ngModel)]="room"
    >
      <ng-template [bsOption]="rooms" let-room>
        <span class="me-auto">{{ room.name }}</span>
        <span class="badge theme-secondary">{{ room.seats }} seats</span>
      </ng-template>
    </bs-combobox>
    <bs-countdown aria-label="Kept for you" [duration]="{ minutes: 5 }">
      <ng-template bsCountdownContent let-minutes="minutes" let-seconds="seconds">
        We keep it for <strong>{{ minutes }} min {{ seconds }} s</strong>.
      </ng-template>
    </bs-countdown>
  `,
})
export class TemplatesExample {
  protected readonly rooms: Room[] = [
    { name: 'Main hall', seats: 240 },
    { name: 'Music room', seats: 32 },
  ];
  protected readonly name = (room: Room) => room.name;
  protected readonly room = signal(this.rooms[0]);
}
