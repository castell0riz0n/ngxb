import { Component, inject, mergeApplicationConfig } from '@angular/core';
import { bootstrapApplication, BootstrapContext } from '@angular/platform-browser';
import { ROUTES } from '@angular/router';
import { provideServerRendering, RenderMode, withRoutes } from '@angular/ssr';
import { BsBottomSheetTag } from '@whiteink/ngxb/bottom-sheet';
import { BsCollapse } from '@whiteink/ngxb/collapse';
import { BsDialog, BsDialogService } from '@whiteink/ngxb/dialog';
import { BsDrawer } from '@whiteink/ngxb/drawer';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';
import { BsToast, BsToastService } from '@whiteink/ngxb/toast';
import { App } from './app/app';
import { appConfig } from './app/app.config';

@Component({ template: 'Text' })
class Content {}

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
class Open {
  constructor() {
    inject(BsToastService).show('Text');
    inject(BsDialogService).open(Content);
  }
}

const config = mergeApplicationConfig(
  // Before the routes of the app, which end with one for every address.
  { providers: [{ provide: ROUTES, multi: true, useValue: [{ path: 'open', component: Open }] }] },
  appConfig,
  {
    providers: [
      provideServerRendering(withRoutes([{ path: '**', renderMode: RenderMode.Prerender }])),
    ],
  },
);

/** Only for `npm run check:server`, which shows that the components can be drawn on a server. */
export default (context: BootstrapContext) => bootstrapApplication(App, config, context);
