import { Component, inject, Injector, signal, TemplateRef, Type, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  BS_APPEARANCE,
  BsAppearance,
  BsConfig,
  BsSlot,
  injectBsAppearance,
  provideBsConfig,
  provideBsScopedConfig,
} from '@whiteink/ngxb';
import { BsAlert } from '@whiteink/ngxb/alert';
import { BsCombobox } from '@whiteink/ngxb/combobox';
import { BsContextMenu } from '@whiteink/ngxb/context-menu';
import { BsCountdown, BsCountdownContent } from '@whiteink/ngxb/countdown';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { BsActiveDialog, BsDialogService } from '@whiteink/ngxb/dialog';
import { BsFab, BsFabAction, BsFabMenu } from '@whiteink/ngxb/fab';
import { BsPopover } from '@whiteink/ngxb/popover';
import { BsScheduler, BsSchedulerEvent } from '@whiteink/ngxb/scheduler';
import { BsTimeline, BsTimelineItem } from '@whiteink/ngxb/timeline';
import { BsToastService } from '@whiteink/ngxb/toast';
import { BsTooltip } from '@whiteink/ngxb/tooltip';

const ROOT: BsConfig = {
  appearance: 'elevated',
  alert: { appearance: 'minimal' },
  combobox: { panelClass: 'root-panel', itemClass: 'root-item' },
  contextMenu: { panelClass: 'root-panel', itemClass: 'root-item' },
  countdown: { layout: 'cards', itemClass: 'root-item', labelClass: 'root-label' },
  datepicker: { panelClass: 'root-panel' },
  dialog: { dialogClass: 'root-dialog', headerClass: 'root-header', footerClass: 'root-footer' },
  fab: { panelClass: 'root-panel', itemClass: 'root-item' },
  popover: { popoverClass: 'root-popover', headerClass: 'root-header', bodyClass: 'root-body' },
  scheduler: { itemClass: 'root-item' },
  timeline: { itemClass: 'root-item' },
  toast: { toastClass: 'root-toast' },
  tooltip: { tooltipClass: 'root-tooltip' },
};

/** The same with other names, for a part of the page. */
const SCOPED: BsConfig = JSON.parse(JSON.stringify(ROOT).replaceAll('root-', 'near-'));
SCOPED.appearance = 'minimal';
SCOPED.alert = { appearance: 'unstyled' };

function render<T>(type: Type<T>) {
  TestBed.configureTestingModule({ providers: [provideBsConfig(ROOT)] });
  const fixture = TestBed.createComponent(type);
  document.body.append(fixture.nativeElement);
  fixture.detectChanges();
  return fixture;
}

const one = (selector: string) => {
  const found = document.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`There is no ${selector}`);
  return found;
};

const PARTS = `
  <div class="near-alert" bsAlert role="note" [appearance]="look()">Alert</div>
  <bs-countdown [duration]="60000" [autoStart]="false" [appearance]="look()" [itemClass]="own()" />
  <bs-fab-menu aria-label="More" scope="container" [appearance]="look()" [open]="true"
    [panelClass]="own()" [itemClass]="own()">
    <button type="button" bsFabAction label="Edit">E</button>
  </bs-fab-menu>
  <button type="button" class="tip" bsTooltip="Tip" [tooltipClass]="own()">Tip</button>
  <button type="button" class="pop" popoverTitle="Title" bsPopover="Text"
    [popoverClass]="own()" [headerClass]="own()" [bodyClass]="own()">Pop</button>
`;

const IMPORTS = [BsAlert, BsCountdown, BsFabMenu, BsFabAction, BsTooltip, BsPopover];

abstract class Parts {
  readonly look = signal<BsAppearance | undefined>(undefined);
  readonly own = signal<string>(undefined as never);
}

describe('What wins', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.replaceChildren();
  });

  @Component({
    imports: [BsFab],
    template: '<button type="button" bsFab aria-label="Add">+</button>',
  })
  class AtRoot {}

  it('the settings of the app win over the defaults', () => {
    render(AtRoot);
    expect(one('.bs-fab').dataset['ngxbAppearance']).toBe('elevated');
  });

  @Component({
    template: '<ng-content />',
    selector: 'app-near',
    providers: [provideBsScopedConfig(SCOPED)],
  })
  class Near {}
  @Component({
    imports: [Near, BsCountdown],
    template: `
      <app-near><bs-countdown class="near" [duration]="1000" /></app-near>
      <bs-countdown class="far" [duration]="1000" />
      <app-near
        ><bs-countdown class="own" [duration]="1000" itemClass="own-item" appearance="default"
      /></app-near>
    `,
  })
  class Nested {}

  it('the nearest settings win over those of the app, and an input wins over both', () => {
    render(Nested);
    const look = (name: string) => one(`.${name}`).dataset['ngxbAppearance'];
    const item = (name: string) => one(`.${name} .card-of-one`).className;
    expect([look('far'), look('near'), look('own')]).toEqual(['elevated', 'minimal', 'default']);
    expect(item('far')).toContain('root-item');
    expect(item('near')).toContain('near-item');
    expect(item('own')).toContain('own-item');
    expect(item('own')).not.toContain('near-item');
  });

  @Component({
    imports: [BsCountdown, BsCountdownContent],
    template: `
      <bs-countdown [duration]="1000">
        <ng-template bsCountdownContent let-seconds="seconds">{{ seconds }} left</ng-template>
      </bs-countdown>
    `,
  })
  class WithTemplate {}

  it('a template wins over a layout from the settings', () => {
    render(WithTemplate);
    expect(one('bs-countdown').querySelector('.card-of-one')).toBeNull();
    expect(one('bs-countdown').textContent).toContain('left');
  });

  @Component({ imports: IMPORTS, template: PARTS })
  class Everything extends Parts {}
  @Component({ imports: IMPORTS, template: PARTS, providers: [provideBsScopedConfig(SCOPED)] })
  class EverythingNear extends Parts {}

  for (const [type, prefix] of [
    [Everything, 'root'],
    [EverythingNear, 'near'],
  ] as const) {
    it(`parts take their classes from the settings: ${prefix}`, async () => {
      // An input that is undefined says nothing, only one that is not there takes the settings.
      TestBed.overrideComponent(type, {
        set: { template: PARTS.replaceAll(/\[\w+(Class|)\]="own\(\)"/g, '') },
      });
      render(type);
      one('.tip').focus();
      await vi.waitFor(() => one(`.tooltip.${prefix}-tooltip`));
      one('.pop').click();
      await vi.waitFor(() => one(`.popover.${prefix}-popover`));
      one(`.popover-header.${prefix}-header`);
      one(`.popover-body.${prefix}-body`);
      one(`.card-of-one.${prefix}-item`);
      one(`.unit.${prefix}-label`);
      one(`.bs-fab-panel.${prefix}-panel`);
      one(`.bs-fab-action.${prefix}-item`);
    });
  }

  it('parts take their classes from the inputs', async () => {
    TestBed.overrideComponent(EverythingNear, {
      set: { template: PARTS.replaceAll('own()', "'mine'") },
    });
    render(EverythingNear);
    one('.tip').focus();
    await vi.waitFor(() => one('.tooltip.mine'));
    one('.pop').click();
    await vi.waitFor(() => one('.popover.mine'));
    one('.popover-header.mine');
    one('.popover-body.mine');
    one('.card-of-one.mine');
    one('.bs-fab-panel.mine');
    one('.bs-fab-action.mine');
    expect(document.querySelector('[class*=near-]:not(.near-alert, .near-label)')).toBeNull();
  });

  const TODAY = new Date(new Date().setHours(0, 0, 0, 0));

  @Component({
    imports: [BsCombobox, BsContextMenu, BsInputDatepicker, BsScheduler, BsTimeline],
    template: `
      <bs-combobox aria-label="Fruit" [options]="['Apple']" />
      <div class="area" [bsContextMenu]="[{ label: 'Cut' }]">Area</div>
      <input class="date" aria-label="Date" bsDatepicker #date="bsDatepicker" />
      <bs-scheduler [events]="events" [itemClass]="ofEvent()" />
      <bs-timeline [items]="items" [date]="today" [itemClass]="ofItem()" />
    `,
    providers: [provideBsScopedConfig(SCOPED)],
  })
  class Bigger {
    readonly today = TODAY;
    readonly events: BsSchedulerEvent[] = [
      { id: 1, title: 'Exam', start: TODAY, end: new Date(TODAY.getTime() + 36e5) },
    ];
    readonly items: BsTimelineItem[] = [{ id: 1, title: 'Plan', start: TODAY }];
    readonly ofEvent = signal<((event: BsSchedulerEvent) => string) | undefined>(undefined);
    readonly ofItem = signal<string | undefined>(undefined);
    readonly picker = viewChild.required<BsInputDatepicker<unknown, unknown>>('date');
  }

  it('the larger ones do the same, and take a function for each item', async () => {
    const fixture = render(Bigger);
    await vi.waitFor(() => one('.event.near-item'));
    one('bs-timeline .item.near-item, bs-timeline .what.near-item');
    fixture.componentInstance.ofEvent.set(({ title }) => `is-${title.toLowerCase()} two`);
    fixture.componentInstance.ofItem.set('mine');
    fixture.detectChanges();
    one('.event.is-exam.two:not(.near-item)');
    one('bs-timeline .mine:not(.near-item)');

    one('bs-combobox [role=combobox]').click();
    await vi.waitFor(() => one('.menu.near-panel .menu-item.near-item'));
    fixture.componentInstance.picker().open();
    await vi.waitFor(() => one('[data-vc-input].near-panel.input-group-ignore'));
    one('.area').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 5 }));
    await vi.waitFor(() => one('bs-context-menu .menu.near-panel .menu-item.near-item'));
  });

  @Component({
    selector: 'app-minimal',
    template: '<ng-content />',
    providers: [provideBsScopedConfig({ appearance: 'minimal' })],
  })
  class Minimal {}
  @Component({
    imports: [BsAlert, BsFab, Minimal],
    template: `
      <app-minimal>
        <button type="button" bsFab aria-label="Add">+</button>
        <p bsAlert>Text</p>
      </app-minimal>
    `,
  })
  class AroundNear {}

  it('one for all is only for those without a section of their own, however far away that is', () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ alert: { appearance: 'unstyled' } })],
    });
    const fixture = TestBed.createComponent(AroundNear);
    document.body.append(fixture.nativeElement);
    fixture.detectChanges();
    expect(one('.bs-fab').dataset['ngxbAppearance']).toBe('minimal');
    expect(one('p').classList).not.toContain('alert');
  });

  @Component({
    imports: [BsFab, Minimal],
    template: '<app-minimal><button type="button" bsFab aria-label="Add">+</button></app-minimal>',
    providers: [{ provide: BS_APPEARANCE, useValue: () => 'elevated' }],
  })
  class Handed {}

  it('BS_APPEARANCE wins over settings, also over nearer ones', () => {
    render(Handed);
    expect(one('.bs-fab').dataset['ngxbAppearance']).toBe('elevated');
  });

  @Component({
    template: '<ng-template #content>Hello</ng-template>',
    providers: [provideBsScopedConfig(SCOPED)],
  })
  class NearCaller {
    readonly content = viewChild.required<TemplateRef<{ $implicit: BsActiveDialog }>>('content');
    readonly dialogs = inject(BsDialogService);
    readonly injector = inject(Injector);
  }

  it('a dialog takes the settings of the injector that it gets', async () => {
    const { dialogs, injector, content } = render(NearCaller).componentInstance;
    dialogs.open(content(), { injector, ariaLabel: 'Hello' });
    await vi.waitFor(() => one('dialog.near-dialog:not(.root-dialog)'));
    dialogs.dismissAll();
  });

  @Component({ template: '<ng-template #content>Hello</ng-template>' })
  class Caller {
    readonly content = viewChild.required<TemplateRef<unknown>>('content');
    readonly dialogs = inject(BsDialogService);
    readonly toasts = inject(BsToastService);
  }

  it('services take the settings of the app, and their options win', async () => {
    const { dialogs, toasts } = render(Caller).componentInstance;
    void dialogs.confirm({ title: 'Sure?', footerClass: 'mine' });
    await vi.waitFor(() => one('dialog.root-dialog .dialog-header.root-header'));
    one('.dialog-footer.mine:not(.root-footer)');
    dialogs.dismissAll();
    void dialogs.confirm({ title: 'Really?', dialogClass: 'mine' });
    await vi.waitFor(() => one('dialog.mine:not(.root-dialog)'));
    dialogs.dismissAll();
    toasts.show('One');
    await vi.waitFor(() => one('.toast.root-toast'));
    toasts.show('Two', { toastClass: 'mine' });
    await vi.waitFor(() => one('.toast.mine:not(.root-toast)'));
  });

  it('without a look, everything still works', async () => {
    const fixture = render(Everything);
    fixture.componentInstance.look.set('unstyled');
    fixture.detectChanges();
    const alert = one('[bsAlert], .near-alert');
    expect(alert.classList).not.toContain('alert');
    expect(alert.getAttribute('role')).toBe('note');
    expect(getComputedStyle(one('bs-countdown .card-of-one')).borderTopWidth).toBe('0px');
    expect(one('bs-countdown').getAttribute('role')).toBe('timer');
    const action = one('.bs-fab-action');
    expect(action.getAttribute('role')).toBe('menuitem');
    expect(getComputedStyle(action).boxShadow).toBe('none');
    await vi.waitFor(() => expect(getComputedStyle(action).visibility).toBe('visible'));
    action.focus();
    action.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    await vi.waitFor(() => expect(document.querySelector('.bs-fab-panel:popover-open')).toBeNull());
  });
});

describe('Building blocks for own components', () => {
  @Component({
    selector: 'app-card',
    imports: [BsSlot, BsAlert],
    template: `
      <div class="top" bsSlot="card.header" [bsSlotClass]="headerClass()">Top</div>
      <div bsSlot="card.body" [bsSlotStyle]="{ color: 'rgb(1, 2, 3)' }"><p bsAlert>Text</p></div>
    `,
    providers: [
      { provide: BS_APPEARANCE, useFactory: () => inject(Card).appearance },
      provideBsScopedConfig({ card: { headerClass: 'from-settings a' } } as BsConfig),
    ],
  })
  class Card {
    readonly appearance = signal<BsAppearance | undefined>('unstyled');
    readonly headerClass = signal<string | undefined>(undefined);
    readonly look = injectBsAppearance(this.appearance, 'card');
  }

  afterEach(() => document.body.replaceChildren());

  it('bsSlot takes classes from the settings or its input, and keeps its own', () => {
    const fixture = render(Card);
    expect([...one('.top').classList].sort()).toEqual(['a', 'from-settings', 'top']);
    expect(one('.top').dataset['ngxbSlot']).toBe('header');
    expect(one('[data-ngxb-slot=body]').style.color).toBe('rgb(1, 2, 3)');
    fixture.componentInstance.headerClass.set('mine');
    fixture.detectChanges();
    expect(one('.top').className).toBe('top mine');
  });

  it('BS_APPEARANCE gives a look to what is inside, and can change it', () => {
    const fixture = render(Card);
    expect(one('p').classList).not.toContain('alert');
    fixture.componentInstance.appearance.set('elevated');
    fixture.detectChanges();
    expect(one('p').className).toContain('alert');
    expect(one('p').className).toContain('shadow-lg');
    fixture.componentInstance.appearance.set(undefined);
    fixture.detectChanges();
    expect(one('p').className).toContain('bg-transparent');
    expect(fixture.componentInstance.look()).toBe('elevated');
  });
});
