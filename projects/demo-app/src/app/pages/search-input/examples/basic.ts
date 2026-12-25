import { Component, computed, signal } from '@angular/core';
import { BsSearchField } from '@whiteink/ngxb/search-input';

@Component({
  selector: 'app-basic-example',
  imports: [BsSearchField],
  template: `
    <bs-search-input
      aria-label="Search stations"
      placeholder="Search stations"
      shortcut="Control+K"
      (searchChange)="search($event)"
      [loading]="loading()"
    />
    <ul class="list-unstyled mt-3 mb-0">
      @for (station of found(); track station) {
        <li>{{ station }}</li>
      } @empty {
        <li>No station has this in its name.</li>
      }
    </ul>
  `,
})
export class BasicExample {
  private readonly stations = ['Berlin Ostbahnhof', 'Berlin Südkreuz', 'Hamburg Dammtor', 'Köln'];
  private readonly text = signal('');
  protected readonly loading = signal(false);
  protected readonly found = computed(() =>
    this.stations.filter((name) => name.toLowerCase().includes(this.text().toLowerCase())),
  );

  /** Stands for a server that takes a while. */
  protected search(text: string): void {
    this.loading.set(true);
    setTimeout(() => {
      this.text.set(text);
      this.loading.set(false);
    }, 500);
  }
}
