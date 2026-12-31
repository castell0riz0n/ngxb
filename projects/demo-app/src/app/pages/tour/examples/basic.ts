import { Component, inject } from '@angular/core';
import { BsTourAnchor, BsTourService } from '@whiteink/ngxb/tour';

@Component({
  selector: 'app-basic-example',
  imports: [BsTourAnchor],
  template: `
    <div class="d-flex flex-wrap gap-2 mb-3">
      <button type="button" class="btn-outline theme-secondary" bsTourAnchor="berths">
        Berths
      </button>
      <button type="button" class="btn-outline theme-secondary" bsTourAnchor="cargo">Cargo</button>
      <button type="button" class="btn-outline theme-secondary" bsTourAnchor="crew">Crew</button>
    </div>
    <button type="button" class="btn-solid theme-primary" (click)="start()">Show me around</button>
  `,
})
export class BasicExample {
  private readonly tour = inject(BsTourService);

  protected start(): void {
    this.tour.start([
      { target: 'berths', title: 'Where ships lie', text: 'Every berth, and when it is free.' },
      { target: 'cargo', title: 'What they bring', text: 'Containers, with their papers.' },
      { target: 'crew', title: 'Who works today', text: 'Shifts, and how to call somebody.' },
    ]);
  }
}
