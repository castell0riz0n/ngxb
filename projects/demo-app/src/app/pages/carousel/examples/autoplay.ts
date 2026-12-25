import { Component } from '@angular/core';
import {
  BsCarousel,
  BsCarouselItem,
  BsCarouselPlayPause,
  BsCarouselTo,
} from '@whiteink/ngxb/carousel';

@Component({
  selector: 'app-autoplay-example',
  imports: [BsCarousel, BsCarouselItem, BsCarouselPlayPause, BsCarouselTo],
  template: `
    <div
      class="carousel carousel-fade"
      aria-label="What guests say"
      bsCarousel
      autoplay
      interval="4000"
    >
      <div class="carousel-inner rounded-5">
        <div class="carousel-item" bsCarouselItem>
          <p class="bg-2 p-9 mb-0">Breakfast is served until eleven.</p>
        </div>
        <div class="carousel-item" bsCarouselItem interval="8000">
          <p class="bg-2 p-9 mb-0">
            The garden is open all night. Tea is on the house, and the kitchen makes something small
            until one.
          </p>
        </div>
        <div class="carousel-item" bsCarouselItem>
          <p class="bg-2 p-9 mb-0">Bicycles are free for guests.</p>
        </div>
      </div>
      <div class="d-flex justify-content-between align-items-center">
        <button class="btn-icon btn-sm" bsCarouselPlayPause>
          <span class="carousel-icon-pause"></span>
          <span class="carousel-icon-play"></span>
        </button>
        <div class="carousel-indicators">
          <button [bsCarouselTo]="0"></button>
          <button [bsCarouselTo]="1"></button>
          <button [bsCarouselTo]="2"></button>
        </div>
      </div>
    </div>
  `,
})
export class AutoplayExample {}
