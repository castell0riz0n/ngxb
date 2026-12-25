import { Component, ErrorHandler, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsOtpInput } from './otp-input';

@Component({
  imports: [BsOtpInput],
  template: `<div class="otp"><input bsOtpInput maxlength="4" [(value)]="code" /></div>`,
})
class Host {
  readonly code = signal('12');
}

describe('bsOtpInput in a simulated browser', () => {
  it('draws and takes a code', async () => {
    const handleError = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: ErrorHandler, useValue: { handleError } }],
      rethrowApplicationErrors: false,
    });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.value = '1 2 3 4 5';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.code()).toBe('1234');
    expect(fixture.nativeElement.querySelector('.otp-slots').textContent).toBe('1234');
    expect(handleError).not.toHaveBeenCalled();
  });
});
