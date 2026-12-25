import { Component, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsDrawer } from './drawer';

@Component({
  imports: [BsDrawer],
  template: `<dialog bsDrawer responsive="lg" aria-label="Menu">Menu</dialog>`,
})
class Host {}

describe('bsDrawer in a simulated browser', () => {
  it('is drawn without sizes', async () => {
    const handleError = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: ErrorHandler, useValue: { handleError } }],
      rethrowApplicationErrors: false,
    });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toBe('Menu');
    expect(handleError).not.toHaveBeenCalled();
  });
});
