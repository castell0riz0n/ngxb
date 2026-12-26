import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  Directive,
  input,
  inputBinding,
  TemplateRef,
} from '@angular/core';
import { BsTipConfig, BsTipContent, ɵinjectBsConfig, ɵTipBase, ɵTipKind } from '@whiteink/ngxb';

/** Default placement `'top'`, triggers `'hover focus'`. */
export interface BsTooltipConfig extends BsTipConfig {
  tooltipClass?: string;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    tooltip?: BsTooltipConfig;
  }
}

@Component({
  selector: 'ng-component',
  imports: [NgTemplateOutlet],
  template: `
    <!-- Bootstrap colours its start edge but shapes its left one, which only fit in LTR. -->
    <div class="tooltip-arrow" style="position: absolute; direction: ltr"></div>
    <div class="tooltip-inner"><ng-container [ngTemplateOutlet]="template()" />{{ text() }}</div>
  `,
  host: {
    role: 'tooltip',
    // What browsers give a popover, and Bootstrap does not take away.
    style: 'margin: 0; padding: 0; border: 0; background: none; overflow: visible',
  },
})
class Tooltip {
  readonly content = input.required<BsTipContent>();
  protected readonly template = computed(() => {
    const content = this.content();
    return content instanceof TemplateRef ? content : null;
  });
  protected readonly text = computed(() => (this.template() ? '' : this.content()));
}

/** A short text beside an element while the mouse or focus is on it. */
@Directive({ selector: '[bsTooltip]', exportAs: 'bsTooltip' })
export class BsTooltip extends ɵTipBase {
  protected readonly config: BsTooltipConfig = ɵinjectBsConfig().tooltip ?? {};

  readonly bsTooltip = input<BsTipContent>();
  readonly tooltipClass = input(this.config.tooltipClass ?? '');
  /** Not `disabled`, which would take that away from a button. */
  readonly disableTooltip = input(false, { transform: booleanAttribute });

  protected readonly kind: ɵTipKind = {
    name: 'tooltip',
    component: Tooltip,
    placement: 'top',
    triggers: 'hover focus',
    gap: 6,
  };
  protected readonly customClass = this.tooltipClass;
  protected readonly canOpen = computed(() => !!this.bsTooltip() && !this.disableTooltip());

  protected getBindings() {
    return [inputBinding('content', this.bsTooltip)];
  }
}
