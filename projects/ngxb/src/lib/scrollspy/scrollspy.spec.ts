import { Component, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsScrollSpy, BsScrollSpyLink } from './scrollspy';

@Component({
  imports: [BsScrollSpy, BsScrollSpyLink],
  template: `<div bsScrollSpy>
    <a href="#one" bsScrollSpyLink="one">One</a>
    <section id="one">One</section>
  </div>`,
})
class Host {}

describe('bsScrollSpy in a simulated browser', () => {
  it('works without sizes', async () => {
    const handleError = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: ErrorHandler, useValue: { handleError } }],
      rethrowApplicationErrors: false,
    });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.active')).toBeNull();
    expect(handleError).not.toHaveBeenCalled();
  });
});
