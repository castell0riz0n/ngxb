import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsEmptyState } from '@whiteink/ngxb/empty-state';

@Component({
  selector: 'app-empty-state-compact-example',
  imports: [BsEmptyState, FormsModule],
  template: `
    <div class="card" style="max-width: 24rem">
      <div class="card-body">
        <label class="form-label" for="empty-search">City</label>
        <input class="form-control mb-3" id="empty-search" [(ngModel)]="search" />
        <div aria-live="polite">
          @for (city of found(); track city) {
            <div>{{ city }}</div>
          } @empty {
            <bs-empty-state
              compact
              title="No city found"
              [description]="'Nothing begins with “' + search() + '”.'"
            />
          }
        </div>
      </div>
    </div>
  `,
})
export class CompactExample {
  private readonly cities = ['Isfahan', 'Lisbon', 'Shiraz', 'Yazd'];
  protected readonly search = signal('Par');
  protected readonly found = computed(() =>
    this.cities.filter((city) => city.toLowerCase().startsWith(this.search().toLowerCase())),
  );
}
