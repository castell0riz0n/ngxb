import { Component, signal } from '@angular/core';
import {
  BsCarousel,
  BsCarouselItem,
  BsCarouselNext,
  BsCarouselPrev,
  BsCarouselTo,
} from '@whiteink/ngxb/carousel';

@Component({
  selector: 'app-basic-example',
  imports: [BsCarousel, BsCarouselItem, BsCarouselNext, BsCarouselPrev, BsCarouselTo],
  template: `
    <div class="carousel" aria-label="Cities" bsCarousel [(active)]="active">
      <div class="carousel-inner rounded-5">
        @for (city of cities; track city.name) {
          <div class="carousel-item" bsCarouselItem>
            <div class="bg-2 p-9">
              <h3>{{ city.name }}</h3>
              <p class="mb-0">{{ city.text }}</p>
            </div>
          </div>
        }
      </div>
      <div class="d-flex justify-content-between align-items-center">
        <div>
          <button class="btn-icon btn-sm" aria-label="Previous" bsCarouselPrev>
            <span class="carousel-icon-prev"></span>
          </button>
          <button class="btn-icon btn-sm" aria-label="Next" bsCarouselNext>
            <span class="carousel-icon-next"></span>
          </button>
        </div>
        <div class="carousel-indicators">
          @for (city of cities; track city.name) {
            <button [bsCarouselTo]="$index"></button>
          }
        </div>
      </div>
    </div>
  `,
})
export class BasicExample {
  protected readonly active = signal(0);
  protected readonly cities = [
    { name: 'Isfahan', text: 'A river with eleven bridges.' },
    { name: 'Shiraz', text: 'Gardens, and the tomb of a poet.' },
    { name: 'Yazd', text: 'Wind towers in the desert.' },
  ];
}
