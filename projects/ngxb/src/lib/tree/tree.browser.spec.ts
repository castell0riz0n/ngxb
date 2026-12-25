import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsTree, BsTreeNode } from './public-api';

interface Folder {
  id: string;
  children?: Folder[];
}

const FOLDERS: Folder[] = [
  { id: 'docs', children: [{ id: 'plans', children: [{ id: 'map' }] }, { id: 'notes' }] },
  { id: 'locked', children: [{ id: 'secret' }] },
  { id: 'music' },
];

@Component({
  imports: [BsTree],
  template: `
    <h1>Text</h1>
    <div [dir]="dir()">
      <bs-tree
        aria-label="Folders"
        [nodes]="nodes()"
        [nodeLabel]="id"
        [nodeValue]="id"
        [nodeChildren]="children"
        [nodeDisabled]="isLocked"
        [multiple]="multiple()"
        [checkboxes]="checkboxes()"
        [disabled]="disabled()"
        [(value)]="value"
        [(expanded)]="expanded"
        (valueChange)="log.push($event.join())"
      />
    </div>
  `,
})
class Host {
  readonly nodes = signal(FOLDERS);
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly multiple = signal(false);
  readonly checkboxes = signal(false);
  readonly disabled = signal(false);
  readonly value = signal<readonly string[]>([]);
  readonly expanded = signal<readonly string[]>([]);
  readonly log: string[] = [];
  readonly id = ({ id }: Folder) => id;
  readonly children = ({ children }: Folder) => children;
  readonly isLocked = ({ id }: Folder) => id === 'locked';
}

@Component({
  imports: [BsTree, BsTreeNode],
  template: `
    <bs-tree
      aria-label="Folders"
      [nodes]="nodes"
      [loadChildren]="load"
      [hasChildren]="hasChildren"
      [(expanded)]="expanded"
      (loadError)="errors.push($event.node)"
    >
      <ng-template
        [bsTreeNode]="nodes"
        let-node
        let-level="level"
        let-expanded="expanded"
        let-loading="loading"
        >{{ node.toUpperCase() }} {{ level }} {{ expanded }} {{ loading }}</ng-template
      >
    </bs-tree>
  `,
})
class LazyHost {
  readonly nodes = ['a', 'b', 'leaf'];
  readonly expanded = signal<readonly string[]>([]);
  readonly asked: string[] = [];
  readonly errors: string[] = [];
  answer: { resolve(children: string[]): void; reject(error: unknown): void }[] = [];
  readonly hasChildren = (node: string) => node !== 'leaf';
  load = (node: string): Promise<string[]> => {
    this.asked.push(node);
    return new Promise<string[]>((resolve, reject) => this.answer.push({ resolve, reject }));
  };
}

const items = () => [...document.querySelectorAll<HTMLElement>('[role=treeitem]')];
const texts = () => items().map((item) => item.textContent!.trim());
const item = (text: string) => items().find((item) => item.textContent!.trim().startsWith(text))!;
const chevron = (text: string) => item(text).querySelector<HTMLElement>('.toggle')!;
const focused = () => document.activeElement?.textContent?.trim();

async function press(page: Page<unknown>, ...keys: string[]) {
  for (const key of keys) await page.press(`{${key}}`);
}

describe('bs-tree', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('tells screen readers what is inside what', async () => {
    await Page.open(Host, (host) => host.expanded.set(['docs', 'plans']));
    expect(el('bs-tree').role).toBe('tree');
    expect(texts()).toEqual(['docs', 'plans', 'map', 'notes', 'locked', 'music']);
    const about = (name: string) => {
      const { ariaLevel, ariaSetSize, ariaPosInSet, ariaExpanded } = item(name);
      return [ariaLevel, ariaPosInSet, ariaSetSize, ariaExpanded];
    };
    expect(about('docs')).toEqual(['1', '1', '3', 'true']);
    expect(about('map')).toEqual(['3', '1', '1', null]);
    expect(about('notes')).toEqual(['2', '2', '2', null]);
    expect(about('locked')).toEqual(['1', '2', '3', 'false']);
    const start = (name: string) => parseFloat(getComputedStyle(item(name)).paddingInlineStart);
    expect(start('plans')).toBeGreaterThan(start('docs'));
  });

  it.each([
    ['ltr', 'ArrowRight', 'ArrowLeft'],
    ['rtl', 'ArrowLeft', 'ArrowRight'],
  ] as const)('opens, enters, leaves and closes with the arrows, %s', async (dir, into, out) => {
    const page = await Page.open(Host);
    page.host.dir.set(dir);
    await page.settle();
    item('docs').focus();
    await press(page, into);
    expect(page.host.expanded()).toEqual(['docs']);
    expect(focused()).toBe('docs');
    await press(page, into);
    expect(focused()).toBe('plans');
    await press(page, 'ArrowDown');
    expect(focused()).toBe('notes');
    await press(page, out);
    expect(focused()).toBe('docs');
    await press(page, out);
    expect(page.host.expanded()).toEqual([]);
    expect(texts()).toEqual(['docs', 'locked', 'music']);
  });

  it('moves with the other keys, and finds what is typed', async () => {
    const page = await Page.open(Host, (host) => host.expanded.set(['docs']));
    item('docs').focus();
    await press(page, 'End');
    expect(focused()).toBe('music');
    await press(page, 'Home');
    expect(focused()).toBe('docs');
    await page.press('n');
    expect(focused()).toBe('notes');
    expect(page.host.value()).toEqual([]);
  });

  it('chooses one, and opens it with a press', async () => {
    const page = await Page.open(Host);
    await page.click(item('docs'));
    expect(page.host.value()).toEqual(['docs']);
    expect(page.host.expanded()).toEqual(['docs']);
    expect(item('docs').ariaSelected).toBe('true');
    await press(page, 'End', 'Enter', 'Enter');
    expect(page.host.log).toEqual(['docs', 'music']);
    page.host.value.set(['notes']);
    await page.settle();
    expect(item('notes').ariaSelected).toBe('true');
    expect(item('music').ariaSelected).toBe('false');
  });

  it('only opens with the arrow in front', async () => {
    const page = await Page.open(Host);
    await page.click(chevron('docs'));
    expect(page.host.expanded()).toEqual(['docs']);
    expect(page.host.value()).toEqual([]);
    expect(focused()).toBe('docs');
    await page.click(chevron('docs'));
    expect(page.host.expanded()).toEqual([]);
  });

  it('chooses a leaf with a press on the empty place in front', async () => {
    const page = await Page.open(Host);
    await page.click(chevron('music'));
    expect(page.host.value()).toEqual(['music']);
    expect(page.host.expanded()).toEqual([]);
  });

  it('keeps its check boxes when a form around it is reset', async () => {
    @Component({
      imports: [BsTree],
      template: `<form>
        <bs-tree
          aria-label="Folders"
          [nodes]="['a']"
          [nodeValue]="same"
          [nodeLabel]="same"
          [value]="['a']"
          multiple
          checkboxes
        />
        <button type="reset">Reset</button>
      </form>`,
    })
    class Forms {
      readonly same = (name: string) => name;
    }
    const page = await Page.open(Forms);
    const box = () => el<HTMLInputElement>('.check').checked;
    expect(box()).toBe(true);
    await page.click('[type=reset]');
    expect(box()).toBe(true);
  });

  it('chooses several, without opening them', async () => {
    const page = await Page.open(Host, (host) => {
      host.multiple.set(true);
      host.checkboxes.set(true);
    });
    const box = (name: string) => item(name).querySelector('input')!;
    await page.click(box('docs').parentElement!);
    await page.click(item('music'));
    expect(page.host.value()).toEqual(['docs', 'music']);
    expect(page.host.expanded()).toEqual([]);
    expect(item('docs').ariaExpanded).toBe('false');
    expect([box('docs').checked, box('locked').checked, box('music').checked]).toEqual([
      true,
      false,
      true,
    ]);
    // The keys still open it afterwards.
    await press(page, 'Home', 'ArrowRight');
    expect(page.host.expanded()).toEqual(['docs']);
    await page.click(item('docs'));
    expect(page.host.value()).toEqual(['music']);
    expect(page.host.expanded()).toEqual(['docs']);
    expect(item('docs').ariaExpanded).toBe('true');
  });

  it('leaves a disabled node, or a disabled tree, alone', async () => {
    const page = await Page.open(Host);
    item('locked').click();
    chevron('locked').click();
    page.host.disabled.set(true);
    await page.settle();
    item('docs').click();
    chevron('docs').click();
    await page.settle();
    expect(page.host.value()).toEqual([]);
    expect(page.host.expanded()).toEqual([]);
  });

  it('loads children once, when the node first opens', async () => {
    const page = await Page.open(LazyHost);
    expect(item('LEAF').ariaExpanded).toBeNull();
    expect(page.host.asked).toEqual([]);
    item('A').focus();
    await press(page, 'ArrowRight');
    expect(page.host.asked).toEqual(['a']);
    expect(item('A').ariaBusy).toBe('true');
    expect(texts()[0]).toBe('A 1 true true');
    expect(item('A').querySelector('.spinner-border')).not.toBeNull();
    page.host.answer[0].resolve(['x', 'leaf']);
    await page.settle();
    await vi.waitFor(() => expect(texts()[1]).toBe('X 2 false false'));
    expect(item('A').hasAttribute('aria-busy')).toBe(false);
    expect(focused()).toBe('A 1 true false');
    await press(page, 'ArrowLeft', 'ArrowRight');
    expect(page.host.asked).toEqual(['a']);
  });

  it('takes the arrow away when there was nothing to load', async () => {
    const page = await Page.open(LazyHost);
    await page.click(chevron('A'));
    page.host.answer[0].resolve([]);
    await page.settle();
    await vi.waitFor(() => expect(item('A').ariaExpanded).toBeNull());
  });

  it('closes the node again when loading fails, and then can try again', async () => {
    const page = await Page.open(LazyHost);
    await page.click(chevron('B'));
    page.host.answer[0].reject(new Error('No network'));
    await vi.waitFor(() => expect(page.host.errors).toEqual(['b']));
    await page.settle();
    expect(item('B').ariaExpanded).toBe('false');
    expect(page.host.expanded()).toEqual([]);
    await page.click(chevron('B'));
    expect(page.host.asked).toEqual(['b', 'b']);
  });

  it('closes the node again when loading fails at once', async () => {
    const page = await Page.open(LazyHost);
    page.host.load = (node: string) => {
      page.host.asked.push(node);
      throw new Error('No network');
    };
    await page.click(chevron('B'));
    await vi.waitFor(() => expect(page.host.errors).toEqual(['b']));
    await page.settle();
    expect(item('B').ariaExpanded).toBe('false');
    await page.click(chevron('B'));
    await vi.waitFor(() => expect(page.host.asked).toEqual(['b', 'b']));
  });

  it('loads what the app opens, and forgets an answer that comes too late', async () => {
    const page = await Page.open(LazyHost, (host) => host.expanded.set(['a', 'b']));
    expect(page.host.asked).toEqual(['a', 'b']);
    page.fixture.destroy();
    page.host.answer[0].resolve([]);
    page.host.answer[1].reject(new Error('No network'));
    await new Promise((resolve) => setTimeout(resolve));
    expect(page.host.errors).toEqual([]);
  });

  it('turns the arrow with the direction', async () => {
    const page = await Page.open(Host);
    const scale = () => getComputedStyle(chevron('docs')).scale;
    expect(scale()).toBe('none');
    page.host.dir.set('rtl');
    await page.settle();
    expect(scale()).toBe('-1 1');
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    await Page.open(Host, (host) => {
      host.multiple.set(true);
      host.checkboxes.set(true);
      host.expanded.set(['docs']);
      host.value.set(['docs', 'notes']);
    });
    await expectAccessible();
  });
});
