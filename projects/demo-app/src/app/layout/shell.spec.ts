import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Shell } from './shell';

describe('Shell', () => {
  it('lists the pages in a drawer on a small screen, and closes it after a choice', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', component: Shell }])],
    });
    // The simulated browser has dialogs, but cannot open them.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    const harness = await RouterTestingHarness.create('/');
    const element = harness.routeNativeElement!;
    const drawer = element.querySelector<HTMLDialogElement>('nav dialog')!;
    drawer.style.position = 'fixed'; // Bootstrap's CSS does this on a small screen.
    expect(drawer.open).toBe(false);
    element.querySelector<HTMLButtonElement>('button[aria-haspopup=dialog]')!.click();
    await harness.fixture.whenStable();
    expect(drawer.open).toBe(true);
    drawer.querySelector<HTMLAnchorElement>('a[href="/menu"]')!.click();
    await harness.fixture.whenStable();
    await vi.waitFor(() => expect(drawer.open).toBe(false));
  });
});
