import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { cdp, server, userEvent } from 'vitest/browser';
import { el, Page } from '../../../testing/dom';
import { BsButtonToggle } from '../button/public-api';
import {
  BsCarousel,
  BsCarouselItem,
  BsCarouselNext,
  BsCarouselPlayPause,
  BsCarouselPrev,
} from '../carousel/public-api';
import { BsCombobox } from '../combobox/public-api';
import { BsDatepicker } from '../datepicker/public-api';
import { BsGrid, BsGridCell, BsGridRow } from '../grid/public-api';
import { BsListbox, BsListboxOption } from '../listbox/public-api';
import { BsMenubar } from '../menubar/public-api';
import { BsNavOverflow } from '../nav-overflow/public-api';
import { BsDualRange } from '../range/public-api';
import { BsScrollSpy, BsScrollSpyLink } from '../scrollspy/public-api';
import { BsStep, BsStepper } from '../stepper/public-api';
import { BsStrength } from '../strength/public-api';
import { BsTab, BsTabList } from '../tab/public-api';
import { BsTree } from '../tree/public-api';
import { ɵinjectSheetStyles } from './sheet';

/** Only Chromium can be told to use them. */
const forceColors = (isOn: boolean): Promise<unknown> =>
  (cdp() as unknown as { send(method: string, options: object): Promise<unknown> }).send(
    'Emulation.setEmulatedMedia',
    {
      features: isOn
        ? [
            { name: 'forced-colors', value: 'active' },
            // Or colors would be read on their way.
            { name: 'prefers-reduced-motion', value: 'reduce' },
          ]
        : [],
    },
  );

/** What the browser makes of one of the system's colors. */
function system(color: string): string {
  const element = document.body.appendChild(document.createElement('i'));
  element.style.color = color;
  const found = getComputedStyle(element).color;
  element.remove();
  return found;
}

const ownSheet = () =>
  [...document.styleSheets].find(({ ownerNode }) =>
    ownerNode!.textContent!.includes('nav-overflow-menu .menu-item'),
  );

const style = (selector: string, pseudo?: string) => getComputedStyle(el(selector), pseudo);

describe.skipIf(server.browser !== 'chromium')('forced colors', () => {
  beforeEach(async () => {
    await forceColors(true);
    // Without them everything below would differ too.
    expect(matchMedia('(forced-colors: active)').matches).toBe(true);
  });
  afterEach(() => forceColors(false));

  /** Text on `Highlight` gets a plate behind it that hides it, unless the colors are its own. */
  function expectChosen(selector: string, pseudo?: string): void {
    const { backgroundColor, color, forcedColorAdjust } = style(selector, pseudo);
    expect({ backgroundColor, color, forcedColorAdjust }).toEqual({
      backgroundColor: system('Highlight'),
      color: system('HighlightText'),
      forcedColorAdjust: 'none',
    });
  }
  const expectPlain = (selector: string, pseudo?: string) =>
    expect(style(selector, pseudo).backgroundColor).not.toBe(system('Highlight'));

  @Component({
    imports: [
      BsButtonToggle,
      BsGrid,
      BsGridCell,
      BsGridRow,
      BsListbox,
      BsListboxOption,
      BsScrollSpy,
      BsScrollSpyLink,
      BsStep,
      BsStepper,
      BsTab,
      BsTabList,
    ],
    template: `
      <div class="nav nav-underline" bsTabList active="one">
        <button id="tab" class="nav-link" bsTab="one">One <small class="fg-2">1</small></button>
        <button id="other-tab" class="nav-link" bsTab="two">Two</button>
      </div>
      <button id="toggle" class="btn-outline theme-primary" bsButtonToggle [pressed]="true">
        On
      </button>
      <button id="other-toggle" class="btn-outline theme-primary" bsButtonToggle>Off</button>
      <div class="list-group" bsListbox aria-label="Seats" value="a">
        <div id="option" bsListboxOption="a">A</div>
        <div id="other-option" bsListboxOption="b">B</div>
        <div id="disabled-option" bsListboxOption="c" disabled>C</div>
      </div>
      <ol class="stepper" bsStepper [active]="1">
        <li id="done" class="stepper-item" bsStep>One</li>
        <li id="current" class="stepper-item" bsStep>Two</li>
        <li id="open" class="stepper-item" bsStep>Three</li>
      </ol>
      <table bsGrid enableSelection aria-label="Rows">
        <tr bsGridRow>
          <td id="cell" bsGridCell [selected]="true">1</td>
          <td id="other-cell" bsGridCell>2</td>
        </tr>
      </table>
      <nav class="nav nav-pills" bsScrollSpy>
        <a id="link" class="nav-link" href="#first" bsScrollSpyLink="first">First</a>
        <a id="other-link" class="nav-link" href="#second" bsScrollSpyLink="second">Second</a>
      </nav>
      <div id="first" style="height: 2000px"></div>
      <div id="second" style="height: 2000px"></div>
    `,
  })
  class Choices {}

  it.each(['tab', 'toggle', 'option', 'cell'])('a chosen %s', async (id) => {
    await Page.open(Choices);
    expectChosen(`#${id}`);
    expectPlain(`#other-${id}`);
  });

  it('the link to what is being read', async () => {
    const page = await Page.open(Choices);
    await page.click('#link');
    await vi.waitFor(() => expectChosen('#link'));
    expectPlain('#other-link');
  });

  it('steps up to the current one', async () => {
    await Page.open(Choices);
    expectChosen('#done', '::before');
    expectChosen('#current', '::before');
    expectPlain('#open', '::before');
  });

  it('quiet text in what is chosen can be read', async () => {
    await Page.open(Choices);
    expect(style('#tab small').color).toBe(system('HighlightText'));
  });

  it.each(['tab', 'toggle', 'option', 'cell'])('the focus on a chosen %s', async (id) => {
    await Page.open(Choices);
    el(`#${id}`).focus();
    await userEvent.keyboard('{Shift}');
    const { outlineStyle, outlineColor } = style(`#${id}`);
    expect(outlineStyle).toBe('solid');
    // It lies on an option or a cell, and around the others.
    expect(outlineColor).toBe(system(/option|cell/.test(id) ? 'HighlightText' : 'CanvasText'));
  });

  it('a disabled option of a list', async () => {
    await Page.open(Choices);
    expect(style('#disabled-option').color).toBe(system('GrayText'));
    expect(style('#other-option').color).not.toBe(system('GrayText'));
  });

  it('an option that is chosen and disabled can be read, and tells both', async () => {
    @Component({
      imports: [BsListbox, BsListboxOption],
      template: `
        <div class="list-group" bsListbox aria-label="Seats" value="a">
          <div bsListboxOption="a" disabled>A <small class="fg-2">1</small></div>
        </div>
      `,
    })
    class Host {}
    await Page.open(Host);
    const { backgroundColor, color } = style('[role=option]');
    expect([backgroundColor, color]).toEqual([system('GrayText'), system('Canvas')]);
    expect(style('[role=option] small').color).toBe(system('Canvas'));
  });

  it('the option of a combobox that Enter would choose, and a disabled one', async () => {
    @Component({
      imports: [BsCombobox],
      template: `<bs-combobox aria-label="City" [options]="cities" [optionDisabled]="isClosed" />`,
    })
    class Host {
      readonly cities = ['Tehran', 'Shiraz', 'Yazd'];
      readonly isClosed = (city: string) => city === 'Yazd';
    }
    const page = await Page.open(Host);
    await page.click('[role=combobox]');
    await page.press('{ArrowDown}');
    expectChosen('[role=option].active');
    expectPlain('[role=option]:not(.active)');
    expect(style('[role=option].disabled').color).toBe(system('GrayText'));
  });

  it('days, months and arrows of a calendar', async () => {
    @Component({
      imports: [BsDatepicker],
      template: `<bs-datepicker
        mode="range"
        [presets]="presets"
        [value]="value"
        [maxDate]="max"
      />`,
    })
    class Host {
      readonly value = { start: '2026-07-10', end: '2026-07-13' };
      readonly max = '2026-07-20';
      readonly presets = [
        { label: 'These', range: this.value },
        { label: 'Others', range: { start: '2026-07-01', end: '2026-07-02' } },
      ];
    }
    const page = await Page.open(Host);
    const day = (date: number) => `[data-vc-date="2026-07-${date}"] [data-vc-date-btn]`;
    expectChosen(day(10));
    expectChosen(day(13));
    expectChosen('.presets button:first-child');
    expectPlain('.presets button:last-child');
    expectPlain(day(11));
    expect(style(day(11)).borderBlockStartColor).toBe(system('Highlight'));
    expect(style(day(11)).borderBlockStartWidth).not.toBe(style(day(14)).borderBlockStartWidth);
    expect(style(day(21)).color).toBe(system('GrayText'));
    expect(style('[data-vc-arrow=prev]', '::before').backgroundColor).toBe(system('ButtonText'));
    el(day(10)).focus();
    await userEvent.keyboard('{Shift}');
    expect(style(day(10)).outlineColor).toBe(system('HighlightText'));
    // What a range would be, while someone chooses its end.
    await page.click(day(14));
    await userEvent.hover(el(day(17)));
    await page.settle();
    expect(style(day(16)).borderBlockStartStyle).toBe('dashed');
    await page.click('[data-vc=month]');
    expectChosen('[data-vc-months-month-selected]');
    expectPlain('[data-vc-months-month]:not([data-vc-months-month-selected])');
  });

  it('a chosen node of a tree', async () => {
    @Component({
      imports: [BsTree],
      template: `<bs-tree
        aria-label="Places"
        [nodes]="nodes"
        [nodeChildren]="children"
        [value]="chosen"
      />`,
    })
    class Host {
      readonly nodes = ['a', 'b'];
      readonly chosen = ['a'];
      readonly children = (node: string) => (node === 'a' ? ['c'] : []);
    }
    await Page.open(Host);
    expectChosen('[role=treeitem][aria-selected=true]');
    expectPlain('[role=treeitem][aria-selected=false]');
    expect(style('[aria-selected=true] .chevron').backgroundColor).toBe(system('HighlightText'));
    el('[role=treeitem]').focus();
    await userEvent.keyboard('{Shift}');
    expect(style('[role=treeitem]').outlineColor).toBe(system('HighlightText'));
  });

  it('the check box of a chosen row is like the others', async () => {
    @Component({
      imports: [BsCombobox, BsTree],
      template: `
        <bs-tree aria-label="Places" checkboxes [nodes]="names" [value]="names" />
        <bs-combobox aria-label="City" multiple checkboxes [options]="names" />
      `,
    })
    class Host {
      readonly names = ['a', 'b'];
    }
    const page = await Page.open(Host);
    await page.click('[role=combobox]');
    await page.press('{ArrowDown}');
    for (const row of ['[role=treeitem]', '[role=option].active']) {
      expectChosen(row);
      expect(style(`${row} .check`).forcedColorAdjust).toBe('auto');
    }
  });

  it('the part between two thumbs', async () => {
    @Component({
      imports: [BsDualRange],
      template: `
        <bs-dual-range [value]="[20, 60]" />
        <bs-dual-range id="disabled" [value]="[20, 60]" disabled />
      `,
    })
    class Host {}
    await Page.open(Host);
    expect(style('.fill').backgroundColor).toBe(system('Highlight'));
    expect(style('#disabled .fill').backgroundColor).toBe(system('GrayText'));
    // Each thumb would fill the track from its start.
    for (const name of ['bg', 'fill-bg', 'disabled-bg']) {
      expect(style('input').getPropertyValue(`--bs-range-track-${name}`)).toBe('transparent');
    }
  });

  it('the strength of a password', async () => {
    @Component({
      imports: [BsStrength],
      template: `
        <div class="strength" [bsStrength]="'x'" [scorer]="fair">
          @for (part of [1, 2, 3, 4]; track part) {
            <div class="strength-segment"></div>
          }
        </div>
        <div class="strength-bar" [bsStrength]="'x'" [scorer]="fair"></div>
      `,
    })
    class Host {
      readonly fair = () => 'fair' as const;
    }
    await Page.open(Host);
    expect(style('.strength-segment.active').backgroundColor).toBe(system('Highlight'));
    expectPlain('.strength-segment:not(.active)');
    expect(style('.strength-segment:not(.active)').outlineStyle).toBe('solid');
    expect(style('.strength-bar').outlineStyle).toBe('solid');
    expect(style('.strength-bar', '::after').backgroundColor).toBe(system('Highlight'));
  });

  it('the arrows of a carousel', async () => {
    @Component({
      imports: [BsCarousel, BsCarouselItem, BsCarouselNext, BsCarouselPlayPause, BsCarouselPrev],
      template: `
        <div class="carousel" aria-label="Cities" bsCarousel ends="stop">
          <div class="carousel-inner">
            <div class="carousel-item" bsCarouselItem>One</div>
            <div class="carousel-item" bsCarouselItem>Two</div>
          </div>
          <button aria-label="Back" bsCarouselPrev><span class="carousel-icon-prev"></span></button>
          <button aria-label="On" bsCarouselNext><span class="carousel-icon-next"></span></button>
          <button bsCarouselPlayPause>
            <span class="carousel-icon-pause"></span><span class="carousel-icon-play"></span>
          </button>
        </div>
      `,
    })
    class Host {}
    await Page.open(Host);
    for (const icon of ['next', 'pause', 'play']) {
      expect(style(`.carousel-icon-${icon}`).backgroundColor).toBe(system('ButtonText'));
    }
    expect(style('.carousel-icon-prev').backgroundColor).toBe(system('GrayText'));
  });

  it('the current link among those that did not fit', async () => {
    @Component({
      imports: [BsNavOverflow],
      template: `
        <div bsNavOverflow style="width: 150px">
          <ul class="nav">
            @for (link of ['A', 'B', 'C', 'D']; track link) {
              <li class="nav-item" style="width: 70px">
                <a class="nav-link" [class.active]="link === 'C'" href="#x">{{ link }}</a>
              </li>
            }
          </ul>
        </div>
      `,
    })
    class Host {}
    const page = await Page.open(Host);
    await vi.waitFor(() => el('.nav-overflow-toggle').click());
    await page.settle();
    expect(style('.menu-item.active').outlineStyle).toBe('solid');
    expect(style('.menu-item:not(.active)').outlineStyle).toBe('none');
  });

  it('the handle of a sheet', async () => {
    @Component({ template: `<div class="bs-sheet"><div class="bs-sheet-handle"></div></div>` })
    class Host {
      constructor() {
        ɵinjectSheetStyles();
      }
    }
    await Page.open(Host);
    expect(style('.bs-sheet-handle', '::before').backgroundColor).toBe(system('CanvasText'));
  });

  // Together on a page, one brings them for all.
  it('each directive brings the styles itself', async () => {
    @Component({ imports: [BsTabList], template: `<div bsTabList></div>` })
    class Tabs {}
    @Component({ imports: [BsButtonToggle], template: `<button bsButtonToggle></button>` })
    class Toggle {}
    @Component({ imports: [BsListbox], template: `<div bsListbox></div>` })
    class List {}
    @Component({ imports: [BsStepper], template: `<ol bsStepper></ol>` })
    class Steps {}
    @Component({
      imports: [BsGrid, BsGridRow, BsGridCell],
      template: `<table bsGrid>
        <tr bsGridRow>
          <td bsGridCell></td>
        </tr>
      </table>`,
    })
    class Grid {}
    @Component({ imports: [BsScrollSpy], template: `<nav bsScrollSpy></nav>` })
    class Spy {}
    @Component({ imports: [BsMenubar], template: `<div bsMenubar></div>` })
    class Bar {}
    for (const host of [Tabs, Toggle, List, Steps, Grid, Spy, Bar]) {
      TestBed.resetTestingModule();
      expect(ownSheet(), host.name).toBeUndefined();
      await Page.open<unknown>(host);
      expect(ownSheet(), host.name).toBeDefined();
    }
  });

  it('changes nothing for anyone else', async () => {
    await Page.open(Choices);
    expect([...ownSheet()!.cssRules].map((rule) => (rule as CSSMediaRule).conditionText)).toEqual([
      '(forced-colors: active)',
    ]);
  });
});
