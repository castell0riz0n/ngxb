import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsTab, BsTabContent, BsTabList, BsTabPanel } from './public-api';

@Component({ selector: 'app-map', template: 'Map' })
class TripMap {
  static made = 0;
  constructor() {
    TripMap.made++;
  }
}

@Component({
  imports: [BsTab, BsTabContent, BsTabList, BsTabPanel, TripMap],
  template: `
    <h1>Trips</h1>
    <ul class="nav nav-tabs" bsTabList #tabs="bsTabList" aria-label="Trip" [(active)]="active">
      @for (name of names(); track name) {
        <li class="nav-item">
          <button
            class="nav-link"
            [bsTab]="name"
            [disabled]="name === off()"
            [attr.data-tab]="name"
          >
            {{ name }}
          </button>
        </li>
      }
    </ul>
    <div class="tab-content">
      <div data-panel="Plan" bsTabPanel="Plan" [tabList]="tabs" tabindex="0">First day</div>
      <div data-panel="The map" bsTabPanel="The map" [tabList]="tabs" tabindex="0">
        <app-map *bsTabContent />
      </div>
      <div data-panel="Cost" bsTabPanel="Cost" [tabList]="tabs" tabindex="0">200</div>
    </div>
  `,
})
class Host {
  readonly names = signal(['Plan', 'The map', 'Cost']);
  readonly active = signal<string | undefined>(undefined);
  readonly off = signal('');
}

@Component({
  imports: [BsTab, BsTabList, BsTabPanel],
  template: `
    <div
      class="nav flex-column"
      bsTabList
      #tabs="bsTabList"
      aria-orientation="vertical"
      aria-label="Trip"
    >
      <a id="up" class="nav-link" href="#up" bsTab="up">Up</a>
      <a id="off" class="nav-link disabled" href="#off" aria-disabled="true" bsTab="off">Off</a>
      <a id="down" class="nav-link" href="#down" bsTab="down">Down</a>
    </div>
    <div id="up-panel" bsTabPanel="up" [tabList]="tabs">Up there</div>
  `,
})
class Vertical {}

const tab = (name: string) => el(`[data-tab="${name}"]`);
const panel = (name: string) => el(`[data-panel="${name}"]`);
const drawn = () =>
  [...document.querySelectorAll<HTMLElement>('[data-panel]')]
    .filter((element) => element.getClientRects().length)
    .map((element) => element.dataset['panel']);
const focused = () => document.activeElement?.textContent?.trim();

describe('[bsTabList]', () => {
  beforeEach(() => (TripMap.made = 0));
  afterEach(() => {
    document.documentElement.dir = '';
    document.documentElement.removeAttribute('data-bs-theme');
  });

  it('shows the first tab unless told otherwise', async () => {
    const page = await Page.open(Host);
    expect(drawn()).toEqual(['Plan']);
    page.host.active.set('Cost');
    await page.settle();
    expect(drawn()).toEqual(['Cost']);
    expect(tab('Cost').classList.contains('active')).toBe(true);
    expect(tab('Plan').classList.contains('active')).toBe(false);
  });

  it('passes over a first tab that is disabled', async () => {
    await Page.open(Host, (host) => host.off.set('Plan'));
    expect(drawn()).toEqual(['The map']);
  });

  it('shows a tab once there is one that is not disabled', async () => {
    @Component({
      imports: [BsTab, BsTabList],
      template: `<div class="nav" bsTabList aria-label="Trip">
        <button bsTab="a" [disabled]="off()">A</button>
        <button bsTab="b" [disabled]="off()">B</button>
      </div>`,
    })
    class Loading {
      readonly off = signal(true);
    }
    const page = await Page.open(Loading);
    page.host.off.set(false);
    await page.settle();
    await page.settle();
    const states = [...document.querySelectorAll('[bsTab]')].map((tab) => [
      tab.ariaSelected,
      tab.getAttribute('tabindex'),
    ]);
    expect(states).toEqual([
      ['true', '0'],
      ['false', '-1'],
    ]);
  });

  it('can be reached with the keyboard when the active tab is disabled', async () => {
    const page = await Page.open(Host, (host) => {
      host.active.set('The map');
      host.off.set('The map');
    });
    expect(drawn()).toEqual(['The map']);
    expect(tab('Plan').tabIndex).toBe(0);
    page.host.off.set('');
    await page.settle();
    await page.settle();
    expect(tab('Plan').tabIndex).toBe(-1);
    expect(tab('The map').tabIndex).toBe(0);
  });

  it('goes on from a disabled link that has focus', async () => {
    const page = await Page.open(Vertical);
    for (const [key, id] of [
      ['{ArrowDown}', 'down'],
      ['{ArrowUp}', 'up'],
    ]) {
      el('#off').focus();
      await page.press(key);
      expect(document.activeElement!.id).toBe(id);
    }
  });

  it('keeps ids that are bound', async () => {
    @Component({
      imports: [BsTab, BsTabList, BsTabPanel],
      template: `<div class="nav" bsTabList #tabs="bsTabList" aria-label="Trip">
          <button bsTab="a" [id]="id() + '-tab'">A</button>
        </div>
        <div bsTabPanel="a" [tabList]="tabs" [id]="id()">Text</div>`,
    })
    class Bound {
      readonly id = signal('one');
    }
    const page = await Page.open(Bound);
    page.host.id.set('two');
    await page.settle();
    expect(el('[bsTab]').id).toBe('two-tab');
    expect(el('[bsTab]').getAttribute('aria-controls')).toBe('two');
    expect(el('[bsTabPanel]').id).toBe('two');
    expect(el('[bsTabPanel]').getAttribute('aria-labelledby')).toBe('two-tab');
  });

  it('changes with a click', async () => {
    const page = await Page.open(Host);
    await page.click(tab('Cost'));
    expect(drawn()).toEqual(['Cost']);
    expect(page.host.active()).toBe('Cost');
  });

  it('tells screen readers what belongs together', async () => {
    await Page.open(Host);
    expect(el('ul').role).toBe('tablist');
    expect([...document.querySelectorAll('li')].map((li) => li.role)).toEqual(
      Array(3).fill('presentation'),
    );
    for (const name of ['Plan', 'The map', 'Cost']) {
      expect(tab(name).role).toBe('tab');
      expect(tab(name).getAttribute('type')).toBe('button');
      expect(tab(name).ariaSelected).toBe(String(name === 'Plan'));
      expect(tab(name).tabIndex).toBe(name === 'Plan' ? 0 : -1);
      expect(tab(name).getAttribute('aria-controls')).toBe(panel(name).id);
      expect(panel(name).role).toBe('tabpanel');
      expect(panel(name).getAttribute('aria-labelledby')).toBe(tab(name).id);
      expect(tab(name).id).not.toMatch(/\s/);
    }
  });

  it.each<['ltr' | 'rtl', string, string]>([
    ['ltr', '{ArrowRight}', '{ArrowLeft}'],
    ['rtl', '{ArrowLeft}', '{ArrowRight}'],
  ])('moves with the arrows in %s', async (dir, next, previous) => {
    document.documentElement.dir = dir;
    const page = await Page.open(Host);
    tab('Plan').focus();
    // In Firefox, the focus was twice on the page after the last key, and nobody knows why.
    const log: string[] = [];
    const note = (event: Event) => {
      const { type, target, defaultPrevented } = event;
      const { key, relatedTarget } = event as KeyboardEvent & FocusEvent;
      const nameOf = (it: unknown) =>
        it instanceof HTMLElement ? (it.dataset['tab'] ?? it.tagName) : String(it);
      const state = `prevented ${defaultPrevented}, window ${document.hasFocus()}`;
      log.push(`${type} ${key} at ${nameOf(target)}, to ${nameOf(relatedTarget)}, ${state}`);
    };
    const types = ['keydown', 'focusin', 'focusout', 'focus', 'blur', 'mousedown'];
    for (const type of types) window.addEventListener(type, note);
    onTestFinished(() => types.forEach((type) => window.removeEventListener(type, note)));
    const steps = [next, next, next, previous, '{Home}', '{End}', '{ArrowDown}'];
    const seen = [];
    for (const key of steps) {
      await page.press(key);
      seen.push(focused());
      expect(drawn(), log.join('\n')).toEqual([focused()]);
    }
    expect(seen).toEqual(['The map', 'Cost', 'Plan', 'Cost', 'Plan', 'Cost', 'Cost']);
    await page.press('{Tab}');
    expect(document.activeElement).toBe(panel('Cost'));
  });

  it('passes over disabled tabs, and leaves shortcuts alone', async () => {
    const page = await Page.open(Host, (host) => host.off.set('The map'));
    tab('Plan').focus();
    await page.press('{ArrowRight}');
    expect(focused()).toBe('Cost');
    const event = new KeyboardEvent('keydown', {
      key: 'ArrowLeft',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    tab('Cost').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(page.host.active()).toBe('Cost');
  });

  it('moves up and down when it is vertical, also with links', async () => {
    const page = await Page.open(Vertical);
    el('#up').focus();
    await page.press('{ArrowDown}');
    expect(document.activeElement).toBe(el('#down'));
    await page.press('{ArrowRight}');
    expect(document.activeElement).toBe(el('#down'));
    await page.press('{ArrowDown}');
    expect(document.activeElement).toBe(el('#up'));
    el('#off').click();
    el('#down').click();
    await page.settle();
    expect(el('#off').ariaSelected).toBe('false');
    expect(el('#down').ariaSelected).toBe('true');
    expect(location.hash).toBe('');
  });

  it('keeps ids of your own', async () => {
    await Page.open(Vertical);
    expect(el('#up').getAttribute('aria-controls')).toBe('up-panel');
    expect(el('#up-panel').getAttribute('aria-labelledby')).toBe('up');
  });

  it('makes lazy contents once, when they are first shown', async () => {
    const page = await Page.open(Host);
    expect(TripMap.made).toBe(0);
    await page.click(tab('The map'));
    expect(panel('The map').textContent).toContain('Map');
    await page.click(tab('Plan'));
    await page.click(tab('The map'));
    expect(TripMap.made).toBe(1);
  });

  it('shows the first tab when the active one goes away', async () => {
    const page = await Page.open(Host, (host) => host.active.set('Cost'));
    page.host.names.set(['Plan', 'The map']);
    await page.settle();
    expect(drawn()).toEqual(['Plan']);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    await Page.open(Host);
    await vi.waitFor(() => expect(panel('Plan').getAnimations()).toEqual([]));
    await expectAccessible();
  });

  it('only uses classes that Bootstrap has', () => {
    expect(styledClasses(/^tab-/)).toEqual(['tab-content', 'tab-pane', 'tab-pane-instant']);
  });
});
