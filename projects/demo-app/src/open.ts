import {
  AfterViewInit,
  Component,
  EnvironmentProviders,
  inject,
  Provider,
  viewChild,
} from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import { ROUTES } from '@angular/router';
import { BsBottomSheetTag } from '@whiteink/ngxb/bottom-sheet';
import { BsCollapse } from '@whiteink/ngxb/collapse';
import { BsCombobox } from '@whiteink/ngxb/combobox';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { BsDialog, BsDialogService } from '@whiteink/ngxb/dialog';
import { BsDrawer } from '@whiteink/ngxb/drawer';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';
import { BsPopover } from '@whiteink/ngxb/popover';
import { BsToast, BsToastService } from '@whiteink/ngxb/toast';
import { BsTooltip } from '@whiteink/ngxb/tooltip';

/** Everything that opens is closed in the examples. Here it is open from the start. */
@Component({
  imports: [BsBottomSheetTag, BsCollapse, BsDialog, BsDrawer, BsMenu, BsMenuToggle, BsToast],
  template: `
    <h1>Open</h1>
    <dialog bsDialog [open]="true" aria-label="Dialog">Text</dialog>
    <dialog bsDrawer [open]="true" aria-label="Drawer">Text</dialog>
    <bs-bottom-sheet [open]="true" aria-label="Sheet">Text</bs-bottom-sheet>
    <button type="button" [bsMenuToggle]="menu">Menu</button>
    <div bsMenu #menu="bsMenu" [open]="true"><button class="menu-item">Text</button></div>
    <div bsCollapse [open]="true">Text</div>
    <div bsToast [open]="true">Text</div>
  `,
})
class Open {}

@Component({ template: 'Text' })
class Content {}

/** The same, for what an app opens with a method. */
@Component({
  imports: [BsCombobox, BsInputDatepicker, BsPopover, BsTooltip],
  template: `
    <h1>Opened</h1>
    <button type="button" bsTooltip="Text">Tooltip</button>
    <button type="button" bsPopover="Text">Popover</button>
    <input bsDatepicker aria-label="Date" />
    <bs-combobox aria-label="Room" [options]="['Single', 'Double']" />
  `,
})
class Opened implements AfterViewInit {
  private readonly toasts = inject(BsToastService);
  private readonly dialogs = inject(BsDialogService);
  private readonly tooltip = viewChild.required(BsTooltip);
  private readonly popover = viewChild.required(BsPopover);
  private readonly datepicker = viewChild.required(BsInputDatepicker);
  private readonly combobox = viewChild.required(BsCombobox);

  ngAfterViewInit(): void {
    this.toasts.show('Text');
    this.dialogs.open(Content, { ariaLabel: 'Dialog' });
    this.tooltip().open();
    this.popover().open();
    this.datepicker().open();
    this.combobox().open();
  }
}

/** Only for `npm run check:server`. Goes before the routes of the app, which end with one for every address. */
export const checkProviders: (Provider | EnvironmentProviders)[] = [
  {
    provide: ROUTES,
    multi: true,
    useValue: [
      { path: 'open', component: Open },
      { path: 'opened', component: Opened },
    ],
  },
  provideClientHydration(),
];
