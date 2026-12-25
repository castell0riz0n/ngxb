import { Component, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsCarousel, BsCarouselItem, BsCarouselNext } from './carousel';

@Component({
  imports: [BsCarousel, BsCarouselItem, BsCarouselNext],
  template: `<div class="carousel" bsCarousel #carousel="bsCarousel">
    <div class="carousel-inner">
      <div class="carousel-item" bsCarouselItem>One</div>
      <div class="carousel-item" bsCarouselItem>Two</div>
    </div>
    <button bsCarouselNext>{{ carousel.active() }}</button>
  </div>`,
})
class Host {}

describe('bsCarousel in a simulated browser', () => {
  it('works without sizes', async () => {
    const handleError = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: ErrorHandler, useValue: { handleError } }],
      rethrowApplicationErrors: false,
    });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const button: HTMLElement = fixture.nativeElement.querySelector('button');
    const seen = [button.textContent];
    for (let i = 0; i < 2; i++) {
      button.click();
      await fixture.whenStable();
      seen.push(button.textContent);
    }
    expect(seen).toEqual(['0', '1', '0']);
    expect(fixture.nativeElement.querySelector('[inert]')).toBeNull();
    expect(handleError).not.toHaveBeenCalled();
  });
});
