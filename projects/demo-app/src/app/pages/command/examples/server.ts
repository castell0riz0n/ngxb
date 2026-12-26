import { Component, effect, signal, untracked } from '@angular/core';
import { BsCommand, BsCommandPalette } from '@whiteink/ngxb/command';

const PLACES = ['Bergen', 'Bremen', 'Bristol', 'Porto', 'Piraeus', 'Split', 'Riga', 'Turku'];

@Component({
  selector: 'app-server-example',
  imports: [BsCommandPalette],
  template: `
    <button type="button" class="btn-outline theme-secondary" (click)="open.set(true)">
      Find a port
    </button>
    <bs-command
      filtered
      shortcut=""
      placeholder="The name of a port"
      [commands]="found()"
      [loading]="loading()"
      [(open)]="open"
      [(query)]="query"
      (run)="chosen.set($event.label)"
    />
    <p class="mt-3 mb-0" role="status">{{ chosen() || 'No port yet' }}</p>
  `,
})
export class ServerExample {
  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly loading = signal(false);
  protected readonly found = signal<BsCommand[]>([]);
  protected readonly chosen = signal('');

  constructor() {
    effect((onCleanup) => {
      const query = this.query().trim().toLowerCase();
      if (!this.open()) return;
      untracked(() => this.loading.set(true));
      // As a server would answer. An answer to an older question is not waited for.
      const timer = setTimeout(() => {
        const places = PLACES.filter((name) => name.toLowerCase().includes(query));
        this.found.set(places.map((label) => ({ id: label, label })));
        this.loading.set(false);
      }, 400);
      onCleanup(() => clearTimeout(timer));
    });
  }
}
