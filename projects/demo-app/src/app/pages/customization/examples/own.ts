import { Component, inject, input } from '@angular/core';
import { BS_APPEARANCE, BsAppearance, BsSlot, injectBsAppearance } from '@whiteink/ngxb';
import { BsAlert } from '@whiteink/ngxb/alert';

@Component({
  selector: 'app-panel',
  imports: [BsSlot],
  template: `
    <div class="fw-semibold mb-2" bsSlot="appPanel.header" [bsSlotClass]="headerClass()">
      {{ heading() }}
    </div>
    <ng-content />
  `,
  host: { class: 'd-block p-3', '[class.border]': 'look() !== "unstyled"' },
  // For the components of the library that stand inside.
  providers: [{ provide: BS_APPEARANCE, useFactory: () => inject(Panel).appearance }],
})
export class Panel {
  readonly heading = input.required<string>();
  /** Without one, provideBsConfig({ appPanel: { headerClass } }) says it. */
  readonly headerClass = input<string>();
  readonly appearance = input<BsAppearance>();
  protected readonly look = injectBsAppearance(this.appearance, 'appPanel');
}

@Component({
  selector: 'app-own-example',
  imports: [BsAlert, Panel],
  template: `
    <app-panel class="mb-3" heading="As it is" headerClass="text-uppercase">
      <div class="theme-info" bsAlert role="note">The gym is closed.</div>
    </app-panel>
    <app-panel heading="With less around it" appearance="minimal">
      <div class="theme-info" bsAlert role="note">The gym is closed.</div>
    </app-panel>
  `,
})
export class OwnExample {}
