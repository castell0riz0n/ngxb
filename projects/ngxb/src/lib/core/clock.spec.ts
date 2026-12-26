import { Component, makeStateKey, PLATFORM_ID, TransferState } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ɵinjectClock } from './clock';

const KEY = makeStateKey<number[]>('ngxb-today');
const seen: string[] = [];

@Component({ template: '{{ write() }}' })
class Host {
  readonly clock = ɵinjectClock({ ticks: false });
  write(): string {
    const text = this.clock.today().toDateString();
    seen.push(text);
    return text;
  }
}

describe('ɵinjectClock', () => {
  beforeEach(() => (seen.length = 0));

  it('begins with the day of the server, and goes on with its own', async () => {
    const state = TestBed.inject(TransferState);
    state.set(KEY, [2020, 1, 29]);
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(seen[0]).toBe('Sat Feb 29 2020');
    expect(fixture.nativeElement.textContent).toBe(new Date().toDateString());
    // What comes later does not begin with it.
    await vi.waitFor(() => expect(state.hasKey(KEY)).toBe(false));
  });

  it('tells the browser the day of the server, but no time', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const now = new Date();
    const clock = TestBed.runInInjectionContext(() => ɵinjectClock({ ticks: false }));
    expect(clock.now()).toBeNull();
    expect(TestBed.inject(TransferState).get(KEY, [])).toEqual([
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    ]);
  });
});
