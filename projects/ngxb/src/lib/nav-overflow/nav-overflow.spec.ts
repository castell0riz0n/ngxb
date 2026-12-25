import { Component, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsNavOverflow } from './nav-overflow';

@Component({
  imports: [BsNavOverflow],
  template: `<div bsNavOverflow>
    <nav class="nav"><a class="nav-item nav-link">Home</a></nav>
  </div>`,
})
class Host {}

describe('bsNavOverflow in a simulated browser', () => {
  it('leaves the nav alone, since nothing has a size there', async () => {
    const handleError = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: ErrorHandler, useValue: { handleError } }],
      rethrowApplicationErrors: false,
    });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toBe('Home');
    expect(handleError).not.toHaveBeenCalled();
    fixture.destroy();
  });
});
