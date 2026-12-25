import { Component, computed, resource, signal } from '@angular/core';
import { BsCombobox } from '@whiteink/ngxb/combobox';

const COUNTRIES = ['Argentina', 'Armenia', 'Iceland', 'India', 'Iran', 'Italy', 'Japan', 'Jordan'];

@Component({
  selector: 'app-server-example',
  imports: [BsCombobox],
  template: `
    <label class="form-label" for="country">Country</label>
    <bs-combobox
      inputId="country"
      search
      [filter]="false"
      [options]="found()"
      [loading]="countries.isLoading()"
      [(value)]="country"
      (searchChange)="query.set($event)"
    />
  `,
})
export class ServerExample {
  protected readonly country = signal<string | null>(null);
  protected readonly query = signal('');
  // Stands in for a request to a server.
  protected readonly countries = resource({
    params: () => this.query().toLowerCase(),
    loader: async ({ params, abortSignal }) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      abortSignal.throwIfAborted();
      return COUNTRIES.filter((country) => country.toLowerCase().includes(params));
    },
  });
  protected readonly found = computed(() =>
    this.countries.hasValue() ? this.countries.value() : [],
  );
}
