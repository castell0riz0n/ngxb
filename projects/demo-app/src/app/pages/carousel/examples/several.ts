import { Component } from '@angular/core';
import {
  BsCarousel,
  BsCarouselItem,
  BsCarouselNext,
  BsCarouselPrev,
} from '@whiteink/ngxb/carousel';

@Component({
  selector: 'app-several-example',
  imports: [BsCarousel, BsCarouselItem, BsCarouselNext, BsCarouselPrev],
  template: `
    <div
      class="carousel"
      style="--bs-carousel-items: 2; --bs-carousel-items-gap: 1rem"
      aria-label="Rooms"
      bsCarousel
      ends="stop"
    >
      <div class="carousel-inner">
        @for (room of rooms; track room) {
          <div class="carousel-item" bsCarouselItem>
            <div class="card">
              <div class="card-body">{{ room }}</div>
            </div>
          </div>
        }
      </div>
      <div>
        <button class="btn-outline theme-secondary btn-sm" bsCarouselPrev>Previous</button>
        <button class="btn-outline theme-secondary btn-sm ms-2" bsCarouselNext>Next</button>
      </div>
    </div>
  `,
})
export class SeveralExample {
  protected readonly rooms = ['Single', 'Double', 'Twin', 'Family', 'Suite'];
}
