import { Component, signal } from '@angular/core';
import { BsNavOverflow } from '@whiteink/ngxb/nav-overflow';

@Component({
  selector: 'app-basic-example',
  imports: [BsNavOverflow],
  template: `
    <label class="form-label" for="width">Width of the nav</label>
    <input
      class="d-block w-100 mb-3"
      id="width"
      type="range"
      min="30"
      max="100"
      [value]="width()"
      (input)="width.set(+$any($event.target).value)"
    />
    <nav aria-label="Travel" [style.inline-size.%]="width()">
      <div bsNavOverflow>
        <ul class="nav nav-tabs">
          @for (page of pages; track page) {
            <li class="nav-item">
              <button
                type="button"
                class="nav-link"
                [class.active]="page === current()"
                [attr.aria-current]="page === current() ? 'page' : null"
                (click)="current.set(page)"
              >
                {{ page }}
              </button>
            </li>
          }
        </ul>
      </div>
    </nav>
    <p class="mt-3 mb-0">You are on: {{ current() }}</p>
  `,
})
export class BasicExample {
  protected readonly pages = ['Home', 'Cities', 'Hotels', 'Flights', 'Restaurants', 'Help'];
  protected readonly current = signal('Home');
  protected readonly width = signal(70);
}
