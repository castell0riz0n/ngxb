import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-chips-example',
  template: `
    <div class="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="Show">
      @for (kind of kinds; track kind) {
        <button
          type="button"
          class="chip theme-primary"
          [class.active]="chosen() === kind"
          [attr.aria-pressed]="chosen() === kind"
          (click)="chosen.set(kind)"
        >
          {{ kind }}
        </button>
      }
    </div>
    <div class="d-flex flex-wrap gap-2" role="group" aria-label="Guests" tabindex="-1" #guestList>
      @for (guest of guests(); track guest) {
        <span class="chip">
          {{ guest }}
          <button
            type="button"
            class="chip-dismiss"
            [attr.aria-label]="'Remove ' + guest"
            (click)="remove(guest); guestList.focus()"
          >
            <svg viewBox="0 0 16 16" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </span>
      } @empty {
        <button
          type="button"
          class="btn-outline theme-secondary btn-sm"
          (click)="guests.set(everyone)"
        >
          Invite them again
        </button>
      }
    </div>
  `,
})
export class ChipsExample {
  protected readonly kinds = ['All', 'Rooms', 'Flights'];
  protected readonly chosen = signal('All');
  protected readonly everyone = ['Sara', 'Omid', 'Noa'];
  protected readonly guests = signal(this.everyone);

  protected remove(guest: string): void {
    this.guests.update((guests) => guests.filter((other) => other !== guest));
  }
}
