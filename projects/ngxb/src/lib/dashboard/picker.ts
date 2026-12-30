import { Component, inject } from '@angular/core';
import { ɵinjectStatus } from '@whiteink/ngxb';
import { BsDrawerDismiss } from '@whiteink/ngxb/drawer';
import { BsEmptyState } from '@whiteink/ngxb/empty-state';
import { BsDashboardService } from './dashboard-service';
import type { BsDashboardCatalogEntry } from './model';
import { STAGE } from './stage';

let lastId = 0;

/** The widgets that are not on the dashboard. It stays open, for more than one. */
@Component({
  selector: 'ng-component',
  imports: [BsDrawerDismiss, BsEmptyState],
  template: `
    <div class="drawer-header">
      <h2 class="drawer-title" tabindex="-1" #heading [id]="id">{{ labels.picker }}</h2>
      <button class="btn-close" [attr.aria-label]="labels.close" bsDrawerDismiss></button>
    </div>
    <div class="drawer-body">
      @for (entry of service.catalog(); track entry.id ?? entry.type) {
        <button
          type="button"
          class="btn-outline theme-secondary"
          (click)="add(entry); heading.focus()"
        >
          @if (entry.icon) {
            <i [class]="entry.icon" aria-hidden="true"></i>
          }
          {{ entry.title }}
        </button>
      } @empty {
        <bs-empty-state compact [title]="labels.pickerEmpty" headingLevel="3" />
      }
    </div>
  `,
  host: { '[attr.aria-labelledby]': 'id' },
  styles: `
    .drawer-body {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .drawer-body > button {
      gap: 0.5rem;
      justify-content: start;
    }
    .drawer-title:focus {
      outline: 0;
    }
  `,
})
export class Picker {
  protected readonly id = `bs-dashboard-picker-${++lastId}`;
  protected readonly service = inject(BsDashboardService);
  protected readonly labels = inject(STAGE).labels;
  private readonly say = ɵinjectStatus();

  protected add({ id, type, title }: BsDashboardCatalogEntry): void {
    if (id) this.service.showWidget(id);
    else this.service.addWidget(type!);
    this.say(this.labels.added(title));
  }
}
