import { Component, effect, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, parkMouse, styledClasses } from '../../../testing/dom';
import {
  BsCarousel,
  BsCarouselItem,
  BsCarouselNext,
  BsCarouselPlayPause,
  BsCarouselPrev,
  BsCarouselTo,
} from './public-api';

@Component({
  imports: [
    BsCarousel,
    BsCarouselItem,
    BsCarouselNext,
    BsCarouselPlayPause,
    BsCarouselPrev,
    BsCarouselTo,
  ],
  template: `
    <h1>Trips</h1>
    <div style="width: 400px">
      <div
        class="carousel"
        [class.carousel-fade]="fade()"
        [style.--bs-carousel-items]="perView()"
        aria-label="Cities"
        bsCarousel
        [(active)]="active"
        [autoplay]="autoplay()"
        [interval]="interval()"
        [ends]="ends()"
        [keyboard]="keyboard()"
        (slid)="slid.push($event)"
      >
        <div class="carousel-inner">
          @for (city of cities(); track city) {
            <div class="carousel-item" bsCarouselItem [interval]="own()[city]">
              <div style="height: 100px">
                <button class="btn-outline">{{ city }}</button>
              </div>
            </div>
          }
        </div>
        <div>
          <button bsCarouselPrev id="prev" class="btn-outline">Previous</button>
          <button bsCarouselNext id="next" class="btn-outline">Next</button>
          <button bsCarouselPlayPause id="play" class="btn-outline">
            <span class="carousel-icon-pause"></span><span class="carousel-icon-play"></span>
          </button>
        </div>
        <div class="carousel-indicators">
          @for (city of cities(); track city) {
            <button [bsCarouselTo]="$index"></button>
          }
        </div>
      </div>
    </div>
    <input aria-label="Name" id="outside" />
  `,
})
class Host {
  readonly cities = signal(['Isfahan', 'Shiraz', 'Yazd', 'Kerman']);
  readonly active = signal(0);
  readonly perView = signal(1);
  readonly fade = signal(false);
  readonly autoplay = signal(false);
  readonly interval = signal(5000);
  readonly own = signal<Record<string, number>>({});
  readonly ends = signal<'wrap' | 'stop'>('wrap');
  readonly keyboard = signal(true);
  readonly slid: number[] = [];
}

const root = () => el('.carousel');
const viewport = () => el('.carousel-inner');
const slides = () => [...document.querySelectorAll<HTMLElement>('.carousel-item')];
/** The slides that can be seen, by where they are. */
const seen = () => {
  const view = viewport().getBoundingClientRect();
  return slides()
    .filter((slide) => {
      const { left, right } = slide.getBoundingClientRect();
      return left > view.left - 2 && right < view.right + 2 && slide.checkVisibility();
    })
    .map((slide) => slide.textContent!.trim());
};
const usable = () =>
  slides()
    .filter((slide) => !slide.inert)
    .map((slide) => slide.textContent!.trim());
const marked = () =>
  [...document.querySelectorAll('.carousel-indicators button')].findIndex(
    (button) => button.ariaCurrent === 'true',
  );
const until = (check: () => void) => vi.waitFor(check, { timeout: 4000 });
const isPlaying = () => root().classList.contains('carousel-playing');

afterEach(() => {
  document.documentElement.dir = '';
  document.documentElement.removeAttribute('data-bs-theme');
  vi.restoreAllMocks();
});

describe.each(['ltr', 'rtl'])('bsCarousel in %s', (dir) => {
  beforeEach(() => {
    document.documentElement.dir = dir;
  });

  it('moves with its buttons, and around the ends', async () => {
    const page = await Page.open(Host);
    expect(seen()).toEqual(['Isfahan']);
    await page.click('#next');
    expect(page.host.active()).toBe(1);
    expect(marked()).toBe(1);
    await until(() => expect(seen()).toEqual(['Shiraz']));
    await page.click('#prev');
    await page.click('#prev');
    expect(page.host.active()).toBe(3);
    await until(() => expect(seen()).toEqual(['Kerman']));
    await page.click('#next');
    await until(() => expect(seen()).toEqual(['Isfahan']));
    expect(page.host.active()).toBe(0);
  });

  it('moves with the arrow keys', async () => {
    const page = await Page.open(Host);
    const [next, previous] = dir === 'rtl' ? ['Left', 'Right'] : ['Right', 'Left'];
    el('#play').focus();
    await page.press(`{Arrow${next}}`);
    await page.press(`{Arrow${next}}`);
    expect(page.host.active()).toBe(2);
    await until(() => expect(seen()).toEqual(['Yazd']));
    await page.press(`{Arrow${previous}}`);
    await until(() => expect(seen()).toEqual(['Shiraz']));
    page.host.keyboard.set(false);
    await page.settle();
    await page.press(`{Arrow${previous}}`);
    expect(page.host.active()).toBe(1);
  });

  it('follows when someone scrolls it, and stays there', async () => {
    const page = await Page.open(Host);
    slides()[2].scrollIntoView({ behavior: 'instant', inline: 'start', block: 'nearest' });
    await until(() => expect(page.host.active()).toBe(2));
    await until(() => expect(page.host.slid).toEqual([2]));
    expect(seen()).toEqual(['Yazd']);
    expect(marked()).toBe(2);
    expect(usable()).toEqual(['Yazd']);
  });

  it('stops at the ends, and keeps focus there', async () => {
    const page = await Page.open(Host, (host) => {
      host.ends.set('stop');
      host.active.set(2);
    });
    expect(seen()).toEqual(['Yazd']);
    const [prev, next] = [el('#prev'), el('#next')];
    expect([prev.ariaDisabled, next.ariaDisabled]).toEqual([null, null]);
    next.focus();
    await page.press('{Enter}');
    expect(next.ariaDisabled).toBe('true');
    expect(next.classList).toContain('disabled');
    expect(document.activeElement).toBe(next);
    await page.press('{Enter}');
    expect(page.host.active()).toBe(3);
    await until(() => expect(seen()).toEqual(['Kerman']));
    page.host.active.set(0);
    await page.settle();
    await until(() => expect(seen()).toEqual(['Isfahan']));
    expect([prev.ariaDisabled, next.ariaDisabled]).toEqual(['true', null]);
  });

  it('shows several at once, without clicks that do nothing', async () => {
    const page = await Page.open(Host, (host) => host.perView.set(2));
    expect(seen()).toEqual(['Isfahan', 'Shiraz']);
    expect(usable()).toEqual(['Isfahan', 'Shiraz']);
    await page.click('#next');
    await page.click('#next');
    await until(() => expect(seen()).toEqual(['Yazd', 'Kerman']));
    await until(() => expect(usable()).toEqual(['Yazd', 'Kerman']));
    await page.click('#next');
    await until(() => expect(seen()).toEqual(['Isfahan', 'Shiraz']));

    // The last one cannot be first, but was asked for.
    await page.click('.carousel-indicators button:last-child');
    await until(() => expect(page.host.slid.at(-1)).toBe(3));
    expect(seen()).toEqual(['Yazd', 'Kerman']);
    expect(page.host.active()).toBe(3);
    await page.click('#prev');
    await until(() => expect(seen()).toEqual(['Shiraz', 'Yazd']));
  });
});

describe('bsCarousel', () => {
  it('jumps over several slides, and says once that it is there', async () => {
    const page = await Page.open(Host);
    await page.click('.carousel-indicators button:last-child');
    await until(() => expect(page.host.slid).toEqual([3]));
    expect(seen()).toEqual(['Kerman']);
    page.host.active.set(1);
    await page.settle();
    await until(() => expect(page.host.slid).toEqual([3, 1]));
    expect(seen()).toEqual(['Shiraz']);
  });

  it('stays on its slide when its size changes', async () => {
    const page = await Page.open(Host, (host) => host.active.set(2));
    root().parentElement!.style.width = '300px';
    await until(() => expect(seen()).toEqual(['Yazd']));
    expect(page.host.active()).toBe(2);
  });

  it('stays in range when slides go away', async () => {
    const page = await Page.open(Host, (host) => host.active.set(3));
    page.host.cities.set(['Isfahan', 'Shiraz']);
    await page.settle();
    await until(() => expect(seen()).toEqual(['Shiraz']));
    expect(marked()).toBe(1);
  });

  it('does not lose focus with a slide that leaves', async () => {
    const page = await Page.open(Host);
    slides()[0].querySelector('button')!.focus();
    await page.press('{ArrowRight}');
    await until(() => expect(usable()).toEqual(['Shiraz']));
    expect(document.activeElement).toBe(viewport());
    await page.press('{ArrowRight}');
    expect(page.host.active()).toBe(2);
  });

  it('counts every step, also two at once', async () => {
    const page = await Page.open(Host);
    el('#next').click();
    el('#next').click();
    await page.settle();
    expect(page.host.active()).toBe(2);
    await until(() => expect(seen()).toEqual(['Yazd']));
  });

  it('keeps a slide usable that is far wider than what can be seen', async () => {
    await Page.open(Host, (host) => host.perView.set(0.4));
    await until(() => expect(usable()).toEqual(['Isfahan']));
  });

  it('fades instead of sliding', async () => {
    const page = await Page.open(Host, (host) => host.fade.set(true));
    const shown = () =>
      slides()
        .filter((slide) => getComputedStyle(slide).visibility === 'visible')
        .map((slide) => slide.textContent!.trim());
    expect(shown()).toEqual(['Isfahan']);
    slides()[0].querySelector('button')!.focus();
    await page.press('{ArrowRight}');
    await until(() => expect(shown()).toEqual(['Shiraz']));
    await until(() => expect(page.host.slid).toEqual([1]));
    expect(document.activeElement).toBe(viewport());
  });

  it('leaves the arrow keys to a text field', async () => {
    @Component({
      imports: [BsCarousel, BsCarouselItem],
      template: `<div class="carousel" bsCarousel [(active)]="active">
        <div class="carousel-inner">
          <div class="carousel-item" bsCarouselItem><input aria-label="Name" value="abc" /></div>
          <div class="carousel-item" bsCarouselItem aria-label="Second">Two</div>
        </div>
      </div>`,
    })
    class WithField {
      readonly active = signal(0);
    }
    const page = await Page.open(WithField);
    // With text: from an empty field, Safari itself scrolls whatever is around it.
    const input = el<HTMLInputElement>('input');
    input.focus();
    input.setSelectionRange(0, 0);
    await page.press('{ArrowRight}');
    expect(input.selectionStart).toBe(1);
    expect(page.host.active()).toBe(0);
    expect(slides().map((slide) => slide.ariaLabel)).toEqual(['Slide 1 of 2', 'Second']);
  });

  it('says what is what', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({ carousel: { labels: { slide: (n, total) => `${n} از ${total}` } } }),
      ],
    });
    await Page.open(Host);
    expect(root().role).toBe('group');
    expect(slides()[1].role).toBe('group');
    expect(slides()[1].ariaLabel).toBe('2 از 4');
    expect(document.querySelectorAll('.carousel-indicators button')[1].ariaLabel).toBe('2 از 4');
    expect(viewport().ariaLive).toBe('polite');
    expect(el('#play').ariaLabel).toBe('Play');
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    await Page.open(Host, (host) => host.ends.set('stop'));
    await expectAccessible();
  });

  it('uses the class names of Bootstrap', () => {
    expect(styledClasses(/^carousel/)).toEqual(
      expect.arrayContaining([
        'carousel',
        'carousel-control-play-pause',
        'carousel-fade',
        'carousel-indicators',
        'carousel-inner',
        'carousel-item',
        'carousel-playing',
      ]),
    );
  });
});

describe('bsCarousel by itself', () => {
  const start = (setup: (host: Host) => void = () => {}) =>
    Page.open(Host, (host) => {
      host.autoplay.set(true);
      host.interval.set(300);
      setup(host);
    });

  it('moves on until someone uses it', async () => {
    const page = await start();
    expect(isPlaying()).toBe(true);
    expect(viewport().ariaLive).toBe('off');
    expect(root().style.getPropertyValue('--bs-carousel-interval')).toBe('300ms');
    await until(() => expect(page.host.active()).toBe(2));
    await page.click('#prev');
    expect(isPlaying()).toBe(false);
    expect(viewport().ariaLive).toBe('polite');
    const { length } = page.host.slid;
    await parkMouse();
    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(page.host.slid.length).toBeLessThanOrEqual(length + 1);
    expect(isPlaying()).toBe(false);
  });

  it('waits while it is not displayed', async () => {
    const page = await start((host) => host.ends.set('stop'));
    root().hidden = true;
    root().style.display = 'none';
    const before = page.host.active();
    await new Promise((resolve) => setTimeout(resolve, 1000));
    expect(page.host.active()).toBe(before);
    expect(isPlaying()).toBe(true);
  });

  it('takes one step when an effect asks for one', async () => {
    @Component({
      imports: [BsCarousel, BsCarouselItem],
      template: `<div class="carousel" bsCarousel aria-label="Cities">
        <div class="carousel-inner">
          @for (city of ['A', 'B', 'C', 'D']; track city) {
            <div class="carousel-item" bsCarouselItem [attr.aria-label]="city">{{ city }}</div>
          }
        </div>
      </div>`,
    })
    class Stepping {
      readonly clicks = signal(0);
      readonly carousel = viewChild.required(BsCarousel);
      constructor() {
        effect(() => {
          if (this.clicks()) this.carousel().next();
        });
      }
    }
    const page = await Page.open(Stepping);
    expect(slides().map((slide) => slide.ariaLabel)).toEqual(['A', 'B', 'C', 'D']);
    page.host.clicks.set(1);
    await page.settle();
    expect(page.host.carousel().active()).toBe(1);
  });

  it('waits as long as each slide wants', async () => {
    const page = await start((host) => host.own.set({ Shiraz: 60_000 }));
    await until(() => expect(page.host.active()).toBe(1));
    await page.settle();
    expect(root().style.getPropertyValue('--bs-carousel-interval')).toBe('60000ms');
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(page.host.active()).toBe(1);
  });

  it('waits while the mouse or the focus is in it', async () => {
    const page = await start((host) => host.interval.set(60_000));
    await userEvent.hover(viewport());
    await page.settle();
    expect(isPlaying()).toBe(false);
    await parkMouse();
    await page.settle();
    expect(isPlaying()).toBe(true);
    el('#next').focus();
    await page.settle();
    expect(isPlaying()).toBe(false);
    el('#outside').focus();
    await page.settle();
    expect(isPlaying()).toBe(true);
  });

  it('can be stopped and started with its button', async () => {
    const page = await start((host) => host.interval.set(60_000));
    const button = el('#play');
    expect(button.ariaLabel).toBe('Pause');
    await page.click(button);
    expect(button.ariaLabel).toBe('Play');
    expect(button.classList).toContain('paused');
    expect(isPlaying()).toBe(false);
    // Although the mouse and the focus are on it.
    await page.click(button);
    expect(isPlaying()).toBe(true);
    expect(button.classList).not.toContain('paused');
  });

  it('is over at the last slide when it stops at the ends', async () => {
    const page = await start((host) => {
      host.ends.set('stop');
      host.active.set(2);
    });
    await until(() => expect(page.host.active()).toBe(3));
    await until(() => expect(isPlaying()).toBe(false));
    expect(el('#play').ariaLabel).toBe('Play');
  });

  it('does not start for people who want less motion', async () => {
    const { matchMedia } = window;
    vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
      query.includes('reduce') ? ({ matches: true } as MediaQueryList) : matchMedia(query),
    );
    const page = await start();
    expect(isPlaying()).toBe(false);
    await page.click('#play');
    expect(isPlaying()).toBe(true);
  });
});
