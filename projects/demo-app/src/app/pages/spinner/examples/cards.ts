import { Component, inject } from '@angular/core';
import { BsSpinner, BsSpinnerService } from '@whiteink/ngxb/spinner';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

@Component({
  selector: 'app-spinner-cards-example',
  imports: [BsSpinner],
  template: `
    <div class="d-flex flex-wrap gap-4">
      <div class="card flex-fill" bsSpinner="prices">
        <div class="card-body">
          <h3 class="fs-md">Prices</h3>
          <p>A night costs €84 on average.</p>
          <button type="button" class="btn-outline theme-primary" (click)="loadPrices()">
            Load prices
          </button>
        </div>
      </div>
      <div class="card flex-fill" bsSpinner="weather">
        <div class="card-body">
          <h3 class="fs-md">Weather</h3>
          <p>It will rain on Sunday.</p>
          <button type="button" class="btn-outline theme-primary" (click)="loadWeather()">
            Load weather
          </button>
        </div>
      </div>
    </div>
  `,
})
export class CardsExample {
  private readonly spinner = inject(BsSpinnerService);

  protected loadPrices(): void {
    this.spinner.withSpinner(wait(1000), { name: 'prices', text: 'Loading prices' });
    this.spinner.withSpinner(wait(2500), { name: 'prices', text: 'Loading prices and taxes' });
  }

  protected loadWeather(): void {
    this.spinner.withSpinner(wait(1500), { name: 'weather', type: 'dots' });
  }
}
