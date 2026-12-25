import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsAvatar, BsAvatarGroup, BsAvatarSize, BsAvatarStatus } from './public-api';

const PICTURE = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>';

@Component({
  imports: [BsAvatar, BsAvatarGroup],
  template: `
    <h1>Team</h1>
    <div [dir]="dir()">
      <bs-avatar id="one" [src]="src()" [name]="name()" [size]="size()" [status]="status()" />
      <bs-avatar id="icon"><svg width="8" height="8"></svg></bs-avatar>
      <bs-avatar-group [max]="max()" size="lg">
        @for (person of people(); track person) {
          <bs-avatar [name]="person" />
        }
      </bs-avatar-group>
    </div>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly src = signal<string | null>(null);
  readonly name = signal('Ada Lovelace');
  readonly size = signal<BsAvatarSize | undefined>(undefined);
  readonly status = signal<BsAvatarStatus | null>(null);
  readonly max = signal<number | undefined>(undefined);
  readonly people = signal(['A', 'B', 'C', 'D', 'E']);
}

const avatar = () => el('#one');
const stack = () =>
  [...document.querySelectorAll<HTMLElement>('.avatar-stack > .avatar')].filter(
    (element) => element.offsetWidth,
  );

afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

describe('bs-avatar', () => {
  it.each([
    ['Ada Lovelace', 'A\u200cL'],
    ['Ada King of Lovelace', 'A\u200cL'],
    ['Ada', 'A'],
    ['  Émile - Zola ', 'É\u200cZ'],
    // Not joined into a word.
    ['سارا کریمی', 'س\u200cک'],
    ['', ''],
  ])('shows the first letters of "%s"', async (name, letters) => {
    await Page.open(Host, (host) => host.name.set(name));
    expect(avatar().textContent.trim()).toBe(letters);
    const named = avatar().querySelector('[role=img]');
    expect(named?.getAttribute('aria-label')).toBe(name ? name : undefined);
  });

  it('shows a picture, or the letters if there is none', async () => {
    const page = await Page.open(Host, (host) => host.src.set(PICTURE));
    const image = () => avatar().querySelector('img');
    expect(image()!.alt).toBe('Ada Lovelace');
    expect(avatar().textContent.trim()).toBe('');
    page.host.src.set('data:image/png,none');
    await page.settle();
    await vi.waitFor(() => expect(image()).toBeNull());
    expect(avatar().textContent).toContain('A');
    page.host.src.set(PICTURE);
    await page.settle();
    expect(image()).not.toBeNull();
  });

  it('can show an icon', async () => {
    await Page.open(Host);
    expect(el('#icon svg')).not.toBeNull();
  });

  it('shows a status at the end of the line', async () => {
    const page = await Page.open(Host, (host) => {
      host.status.set('busy');
      host.size.set('xl');
    });
    const status = el('#one .avatar-status');
    expect(status.classList).toContain('status-busy');
    expect(status.textContent.trim()).toBe('Busy');
    expect(avatar().offsetWidth).toBe(64);
    for (const dir of ['ltr', 'rtl'] as const) {
      page.host.dir.set(dir);
      await page.settle();
      const { left, right } = avatar().getBoundingClientRect();
      const { left: x, width } = status.getBoundingClientRect();
      expect(x + width / 2 > (left + right) / 2).toBe(dir === 'ltr');
    }
  });

  it('puts a group over each other in order, and counts the rest', async () => {
    const page = await Page.open(Host);
    expect(stack().map((one) => one.textContent.trim())).toEqual(['A', 'B', 'C', 'D', 'E']);
    page.host.max.set(3);
    await page.settle();
    expect(stack().map((one) => one.textContent.trim())).toEqual(['A', 'B', 'C', '+2']);
    expect(stack().at(-1)!.querySelector('[role=img]')!.ariaLabel).toBe('2 more');
    for (const dir of ['ltr', 'rtl'] as const) {
      page.host.dir.set(dir);
      await page.settle();
      const boxes = stack().map((one) => one.getBoundingClientRect());
      const sign = dir === 'ltr' ? 1 : -1;
      const group = el('.avatar-stack').getBoundingClientRect();
      const start = dir === 'ltr' ? ('left' as const) : ('right' as const);
      expect(boxes[0][start]).toBeCloseTo(group[start], 0);
      for (const [index, box] of boxes.slice(1).entries()) {
        // 48 wide, and three tenths of it over the one before.
        expect((box.left - boxes[index].left) * sign).toBeCloseTo(33.6, 0);
      }
      // Or it would read 2+.
      expect(getComputedStyle(el('.more > span')).direction).toBe('ltr');
    }
    // One setting for all.
    el('.avatar-stack').style.setProperty('--bs-avatar-stack-spacing', '0');
    const [first, , , last] = stack().map((one) => one.getBoundingClientRect().left);
    expect(first - last).toBeCloseTo(48 * 3, 0);
    page.host.people.set(['A', 'B']);
    await page.settle();
    expect(stack()).toHaveLength(2);
  });

  it.each([
    ['ltr', 'left', 1],
    ['rtl', 'right', -1],
  ] as const)('does the same with avatars in links, %s', async (dir, start, sign) => {
    @Component({
      imports: [BsAvatar, BsAvatarGroup],
      template: `<div [dir]="dir">
        <bs-avatar-group max="3" size="lg">
          @for (name of ['A', 'B', 'C', 'D', 'E']; track name) {
            <a href="#"><bs-avatar [name]="name" /></a>
          }
        </bs-avatar-group>
      </div>`,
    })
    class Links {
      readonly dir = dir;
    }
    await Page.open(Links);
    const links = [...document.querySelectorAll<HTMLElement>('.avatar-stack > a')];
    // The last two would be stops of the Tab key with nothing in them.
    expect(links.map((link) => link.checkVisibility())).toEqual([true, true, true, false, false]);
    const shown = [...document.querySelectorAll<HTMLElement>('.avatar-stack .avatar')].filter(
      (one) => one.offsetWidth,
    );
    expect(shown.map((one) => one.textContent.trim())).toEqual(['A', 'B', 'C', '+2']);
    const boxes = shown.map((one) => one.getBoundingClientRect());
    expect(boxes.map(({ width }) => width)).toEqual([48, 48, 48, 48]);
    expect(new Set(boxes.map(({ top }) => Math.round(top))).size).toBe(1);
    expect(boxes[0][start]).toBeCloseTo(el('.avatar-stack').getBoundingClientRect()[start], 0);
    for (const [index, box] of boxes.slice(1).entries()) {
      expect((box.left - boxes[index].left) * sign).toBeCloseTo(33.6, 0);
    }
  });

  it('speaks the language of the page', async () => {
    const labels = { online: 'برخط', more: (count: number) => `${count} نفر دیگر` };
    TestBed.configureTestingModule({ providers: [provideBsConfig({ avatar: { labels } })] });
    await Page.open(Host, (host) => {
      host.status.set('online');
      host.max.set(4);
    });
    expect(el('.avatar-status').textContent.trim()).toBe('برخط');
    expect(document.querySelector('.more [role=img]')!.ariaLabel).toBe('1 نفر دیگر');
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    const page = await Page.open(Host, (host) => {
      host.status.set('away');
      host.max.set(2);
    });
    await expectAccessible();
    page.host.src.set(PICTURE);
    await page.settle();
    await expectAccessible();
  });

  it('uses the class names of Bootstrap', () => {
    expect(styledClasses(/^avatar/)).toEqual(
      expect.arrayContaining(['avatar', 'avatar-img', 'avatar-stack', 'avatar-status']),
    );
  });
});
