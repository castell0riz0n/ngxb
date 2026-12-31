import { Component, computed, inject, signal } from '@angular/core';
import { BsTourAnchor, BsTourRef, BsTourService } from '@whiteink/ngxb/tour';

@Component({
  selector: 'app-once-example',
  imports: [BsTourAnchor],
  template: `
    <div class="d-flex flex-wrap gap-2 align-items-center mb-3">
      <button type="button" class="btn-solid theme-primary" (click)="start()">What is new</button>
      <button type="button" class="btn-outline theme-secondary" (click)="forget()">
        Forget it
      </button>
      <span role="status">{{ said() }}</span>
    </div>
    <label class="form-label" for="tour-search">Search</label>
    <input id="tour-search" class="form-control" type="search" bsTourAnchor="search" />
    @if (hasReports()) {
      <p class="mt-3 mb-0" bsTourAnchor="reports">3 reports are ready.</p>
    }
  `,
})
export class OnceExample {
  private readonly tour = inject(BsTourService);
  private readonly ref = signal<BsTourRef | null | undefined>(undefined);
  protected readonly hasReports = signal(false);
  protected readonly said = computed(() => (this.ref() === null ? 'You have seen it.' : ''));

  protected start(): void {
    const ref = this.tour.start(
      [
        {
          target: 'search',
          title: 'Search everything',
          text: 'It now also finds what is in the reports.',
        },
        {
          target: 'reports',
          title: 'Reports',
          text: 'They are drawn when the tour comes to them.',
          placement: 'top',
          before: () => this.hasReports.set(true),
        },
      ],
      { id: 'example-news', once: true },
    );
    this.ref.set(ref);
  }

  protected forget(): void {
    this.tour.forget('example-news');
    this.ref.set(undefined);
  }
}
