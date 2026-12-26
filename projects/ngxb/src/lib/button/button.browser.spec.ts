import { Component, signal } from '@angular/core';
import { provideBsConfig, provideBsScopedConfig } from '@whiteink/ngxb';
import { TestBed } from '@angular/core/testing';
import { Observable, Subject } from 'rxjs';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsButton, BsButtonAction, BsButtonState, BsButtonToggle } from './public-api';

@Component({
  imports: [BsButton, BsButtonToggle],
  template: `
    <h1>Text</h1>
    <p [dir]="dir()">
      <button
        class="btn-solid theme-secondary"
        id="save"
        bsButton
        [busy]="busy()"
        [(state)]="state"
        [action]="action()"
        [disabled]="disabled()"
        [disabledReason]="reason()"
        [focusableWhenDisabled]="reachable()"
        [busyText]="text()"
        [preserveSize]="preserve()"
        [resetAfter]="resetAfter()"
        [iconPosition]="place()"
        (click)="clicks.set(clicks() + 1)"
        (actionSuccess)="log.push(['success', $event])"
        (actionError)="log.push(['error', $event])"
      >
        Save
      </button>
      <button
        class="btn-outline"
        id="pin"
        bsButton
        bsButtonToggle
        [busy]="busy()"
        [(pressed)]="pin"
      >
        Pin
      </button>
      <a
        class="btn-outline"
        id="link"
        href="#there"
        bsButton
        [busy]="busy()"
        [disabled]="disabled()"
      >
        Go
      </a>
    </p>
    <form (submit)="sent.set(sent() + 1); $event.preventDefault()">
      <input id="field" aria-label="Name" />
      <button class="btn-outline" id="send" type="submit" bsButton [busy]="busy()">
        <ng-template #own let-state>{{ state }}!</ng-template>
        Send
      </button>
      <button class="btn-outline" id="own" bsButton busy [signTemplate]="own">Own</button>
    </form>
  `,
})
class Host {
  readonly dir = signal('ltr');
  readonly busy = signal(false);
  readonly state = signal<BsButtonState>('idle');
  readonly action = signal<BsButtonAction<string> | undefined>(undefined);
  readonly disabled = signal(false);
  readonly reason = signal<string | null>(null);
  readonly reachable = signal(false);
  readonly text = signal('');
  readonly preserve = signal(true);
  readonly resetAfter = signal(60_000);
  readonly place = signal<'start' | 'end'>('start');
  readonly clicks = signal(0);
  readonly sent = signal(0);
  readonly pin = signal(false);
  readonly log: unknown[] = [];
}

const save = () => el<HTMLButtonElement>('#save');
const said = () => document.querySelector('#save + [role=status]')?.textContent;
const size = () => {
  const { width, height } = save().getBoundingClientRect();
  return [width, height];
};

describe('[bsButton]', () => {
  afterEach(() => (location.hash = ''));

  it('blocks clicks, keys, links, toggles and forms while it is busy, and keeps the focus', async () => {
    const page = await Page.open(Host);
    save().focus();
    page.host.busy.set(true);
    await page.settle();
    expect(document.activeElement).toBe(save());
    expect([save().ariaBusy, save().ariaDisabled, save().disabled]).toEqual([
      'true',
      'true',
      false,
    ]);
    await page.press('{Enter}');
    await page.press(' ');
    save().click();
    el('#pin').click();
    el('#link').click();
    el('#send').click();
    el('#field').focus();
    await page.press('{Enter}');
    expect(page.host.clicks()).toBe(0);
    expect(page.host.pin()).toBe(false);
    expect(page.host.sent()).toBe(0);
    expect(location.hash).toBe('');
    page.host.busy.set(false);
    await page.settle();
    save().click();
    el('#pin').click();
    el('#send').click();
    expect([page.host.clicks(), page.host.pin(), page.host.sent()]).toEqual([1, true, 1]);
  });

  it.each(['', 'Saving, please wait…'])('never changes size: "%s"', async (text) => {
    const page = await Page.open(Host, (host) => host.text.set(text));
    const before = size();
    for (const state of ['busy', 'success', 'error', 'idle'] as const) {
      page.host.state.set(state);
      await page.settle();
      expect(size()).toEqual(before);
    }
  });

  it('only takes the room it needs without preserveSize', async () => {
    const page = await Page.open(Host, (host) => {
      host.text.set('Saving, please wait…');
      host.preserve.set(false);
    });
    const [before] = size();
    page.host.busy.set(true);
    await page.settle();
    expect(size()[0]).toBeGreaterThan(before + 20);
  });

  it.each([
    ['ltr', 'start', -1],
    ['ltr', 'end', 1],
    ['rtl', 'start', 1],
    ['rtl', 'end', -1],
  ] as const)('has the sign at the right side of its text: %s, %s', async (dir, place, side) => {
    await Page.open(Host, (host) => {
      host.dir.set(dir);
      host.place.set(place);
      host.text.set('Saving, please wait…');
      host.busy.set(true);
    });
    const middle = (element: Element) => {
      const { left, width } = element.getBoundingClientRect();
      return left + width / 2;
    };
    const way = middle(el('#save bs-spinner-sign')) - middle(save());
    expect(Math.sign(way)).toBe(side);
  });

  it('is busy as long as a promise, and shows how it went for a while', async () => {
    let end!: (value: string) => void;
    const action = vi.fn(() => new Promise<string>((resolve) => (end = resolve)));
    const page = await Page.open(Host, (host) => {
      host.action.set(action);
      host.resetAfter.set(150);
    });
    await page.click('#save');
    expect(page.host.state()).toBe('busy');
    expect(said()).toBe('Loading');
    save().click();
    expect(action).toHaveBeenCalledTimes(1);
    end('ok');
    await vi.waitFor(() => expect(page.host.state()).toBe('success'));
    await page.settle();
    expect(said()).toBe('Done');
    expect(document.querySelectorAll('#save svg').length).toBe(1);
    await vi.waitFor(() => expect(page.host.state()).toBe('idle'));
    expect(page.host.log).toEqual([['success', 'ok']]);
  });

  it('shows and gives errors, also one that is thrown at once', async () => {
    const page = await Page.open(Host, (host) =>
      host.action.set(() => Promise.reject<string>('later')),
    );
    await page.click('#save');
    await vi.waitFor(() => expect(page.host.state()).toBe('error'));
    await page.settle();
    expect(said()).toBe('Failed');
    page.host.action.set(() => {
      throw 'now';
    });
    await page.settle();
    await page.click('#save');
    expect(page.host.log).toEqual([
      ['error', 'later'],
      ['error', 'now'],
    ]);
  });

  it('gives the last value of an observable, and leaves it with the page', async () => {
    const work = new Subject<string>();
    const page = await Page.open(Host, (host) => {
      host.action.set((): Observable<string> => work);
      host.resetAfter.set(0);
    });
    await page.click('#save');
    work.next('a');
    work.next('b');
    expect(page.host.state()).toBe('busy');
    work.complete();
    // No outcome with a time of 0.
    expect(page.host.state()).toBe('idle');
    expect(page.host.log).toEqual([['success', 'b']]);

    const other = new Subject<string>();
    page.host.action.set(() => other);
    await page.settle();
    await page.click('#save');
    expect(other.observed).toBe(true);
    page.fixture.destroy();
    expect(other.observed).toBe(false);
  });

  it('stays idle after an action without a promise', async () => {
    const page = await Page.open(Host, (host) => host.action.set(() => {}));
    await page.click('#save');
    expect(page.host.state()).toBe('idle');
  });

  it('is really disabled, or can have the focus and says why', async () => {
    const page = await Page.open(Host, (host) => host.disabled.set(true));
    expect([save().disabled, save().ariaDisabled]).toEqual([true, 'true']);
    expect([el('#link').tabIndex, el('#link').ariaDisabled]).toEqual([-1, 'true']);
    el('#link').click();
    expect(location.hash).toBe('');

    page.host.reason.set('First choose a day');
    await page.settle();
    expect(save().disabled).toBe(false);
    save().focus();
    await page.settle();
    expect(save().getAttribute('aria-description')).toBe('First choose a day');
    expect(document.querySelector('.tooltip')?.textContent?.trim()).toBe('First choose a day');
    save().click();
    expect(page.host.clicks()).toBe(0);

    page.host.disabled.set(false);
    await page.settle();
    expect(save().getAttribute('aria-description')).toBeNull();
    expect(document.querySelector('.tooltip.show')).toBeNull();
    page.host.reason.set(null);
    page.host.reachable.set(true);
    page.host.disabled.set(true);
    await page.settle();
    expect(save().disabled).toBe(false);
  });

  it('takes a sign of your own', async () => {
    await Page.open(Host);
    expect(el('#own .sign:not(.away)').textContent?.trim()).toBe('busy!');
  });

  it('takes the input before the nearest settings, and these before those of the app', async () => {
    @Component({
      imports: [BsButton],
      template: `<button id="a" bsButton></button><button id="b" bsButton spinner="dots"></button>`,
      providers: [provideBsScopedConfig({ button: { spinner: 'grow' } })],
    })
    class Part {}
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ button: { spinner: 'bars', iconPosition: 'end' } })],
    });
    const { debugElement } = TestBed.createComponent(Part);
    const [a, b] = debugElement.children.map((child) => child.componentInstance as BsButton);
    await Promise.resolve();
    TestBed.tick();
    expect([a.spinner(), a.iconPosition()]).toEqual(['grow', 'end']);
    expect(b.spinner()).toBe('dots');
  });

  it.each([null, 'First choose a day'])(
    'is accessible while it is disabled: %s',
    async (reason) => {
      await Page.open(Host, (host) => {
        host.disabled.set(true);
        host.reason.set(reason);
      });
      if (reason) save().focus();
      await expectAccessible();
    },
  );

  it.each(['idle', 'busy', 'success', 'error'] as const)('is accessible: %s', async (state) => {
    await Page.open(Host, (host) => {
      host.state.set(state);
      host.text.set('Saving');
      host.reason.set('Not yet');
    });
    await expectAccessible();
  });
});

@Component({
  imports: [BsButton],
  template: `
    <label for="code">Code</label>
    <div class="form-control form-adorn" style="inline-size: 20rem">
      <input class="form-ghost" id="code" />
      <button class="btn-solid theme-primary btn-sm" id="check" bsButton [busy]="busy()">
        Check
      </button>
    </div>
  `,
})
class AdornHost {
  readonly busy = signal(false);
}

it('stands inside a field, and the field stays as it is while the button is busy', async () => {
  const page = await Page.open(AdornHost);
  const size = (selector: string) => {
    const { left, right, top, bottom } = el(selector).getBoundingClientRect();
    return [left, right, top, bottom];
  };
  const [field, button] = [size('.form-adorn'), size('#check')];
  expect(button[1]).toBeLessThanOrEqual(field[1]);
  expect(button[3]).toBeLessThanOrEqual(field[3]);
  page.host.busy.set(true);
  await page.settle();
  expect(size('.form-adorn')).toEqual(field);
  expect(size('#check')).toEqual(button);
  await expectAccessible();
});
