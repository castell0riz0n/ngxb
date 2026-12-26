import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  inputBinding,
  Signal,
  TemplateRef,
} from '@angular/core';
import {
  BsSheetOnMobile,
  BsTipConfig,
  BsTipContent,
  ɵinjectBsConfig,
  ɵinjectSheetMode,
  ɵoptionalBoolean,
  ɵsheetAttribute,
  ɵTipBase,
  ɵTipKind,
} from '@whiteink/ngxb';

/** Default placement `'end'`, triggers `'click'`. */
export interface BsPopoverConfig extends BsTipConfig {
  /** Whether a press outside closes it. Default true. */
  autoClose?: boolean;
  popoverClass?: string;
  headerClass?: string;
  bodyClass?: string;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    popover?: BsPopoverConfig;
  }
}

@Component({
  selector: 'ng-component',
  imports: [NgTemplateOutlet],
  template: `
    <!-- Bootstrap colours its start edge but shapes its left one, which only fit in LTR. -->
    <div class="popover-arrow" style="position: absolute; direction: ltr"></div>
    @if (title()) {
      <h3
        class="popover-header"
        [class]="headerClass()"
        role="presentation"
        [id]="host.id + '-title'"
      >
        <ng-container [ngTemplateOutlet]="titleTemplate()" />{{ titleText() }}
      </h3>
    }
    @if (content()) {
      <div class="popover-body" [class]="bodyClass()">
        <ng-container [ngTemplateOutlet]="template()" />{{ text() }}
      </div>
    }
  `,
  // What browsers give a popover, and Bootstrap does not take away.
  host: { style: 'width: max-content; margin: 0; padding: 0; overflow: visible' },
})
class Popover {
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly content = input.required<BsTipContent>();
  readonly title = input.required<BsTipContent>();
  readonly headerClass = input.required<string>();
  readonly bodyClass = input.required<string>();
  protected readonly template = templateOf(this.content);
  protected readonly text = textOf(this.content);
  protected readonly titleTemplate = templateOf(this.title);
  protected readonly titleText = textOf(this.title);
}

/** More about an element, beside it, after a click. */
@Directive({
  selector: '[bsPopover]',
  exportAs: 'bsPopover',
  host: { '[attr.aria-expanded]': 'has("click") ? isOpen() : null' },
})
export class BsPopover extends ɵTipBase {
  private readonly injector = inject(Injector);
  protected readonly config: BsPopoverConfig = ɵinjectBsConfig().popover ?? {};

  readonly bsPopover = input<BsTipContent>();
  readonly popoverTitle = input<BsTipContent>();
  readonly popoverClass = input(this.config.popoverClass ?? '');
  readonly headerClass = input(this.config.headerClass ?? '');
  readonly bodyClass = input(this.config.bodyClass ?? '');
  /** Not `disabled`, which would take that away from a button. */
  readonly disablePopover = input(false, { transform: booleanAttribute });
  readonly autoClose = input(undefined, { transform: ɵoptionalBoolean });
  /** Whether one that opens with a click does so as a sheet at the bottom of a small window. */
  readonly sheetOnMobile = input<BsSheetOnMobile, unknown>(false, {
    transform: (value) => ɵsheetAttribute(value ?? false),
  });
  private readonly isSheet = ɵinjectSheetMode(this.sheetOnMobile);

  protected readonly kind: ɵTipKind = {
    name: 'popover',
    component: Popover,
    placement: 'end',
    triggers: 'click',
    gap: 8,
  };
  protected readonly customClass = this.popoverClass;
  protected readonly canOpen = computed(
    () => !!(this.bsPopover() || this.popoverTitle()) && !this.disablePopover(),
  );

  protected getBindings() {
    return [
      inputBinding('content', this.bsPopover),
      inputBinding('title', this.popoverTitle),
      inputBinding('headerClass', this.headerClass),
      inputBinding('bodyClass', this.bodyClass),
    ];
  }

  /** One that follows the mouse or the focus would hide what it is about. */
  protected override opensSheet(): boolean {
    return this.isSheet() && this.has('click') && !this.has('hover') && !this.has('focus');
  }

  protected override closesOutside(): boolean {
    return super.closesOutside() && (this.autoClose() ?? this.config.autoClose ?? true);
  }

  /** What a click opens may hold buttons and links, which nothing in a tooltip can be. */
  protected override connect(tip: HTMLElement): () => void {
    if (!this.has('click')) {
      tip.role = 'tooltip';
      return super.connect(tip);
    }
    const { element } = this;
    const naming = effect(
      (onCleanup) => {
        if (!this.popoverTitle()) return onCleanup(super.connect(tip));
        tip.role = 'dialog';
        tip.setAttribute('aria-labelledby', `${tip.id}-title`);
        onCleanup(() => {
          tip.removeAttribute('role');
          tip.removeAttribute('aria-labelledby');
        });
      },
      { injector: this.injector },
    );
    element.setAttribute('aria-controls', tip.id);
    return () => {
      naming.destroy();
      element.removeAttribute('aria-controls');
    };
  }
}

function templateOf(content: Signal<BsTipContent>) {
  return computed(() => {
    const value = content();
    return value instanceof TemplateRef ? value : null;
  });
}

function textOf(content: Signal<BsTipContent>) {
  return computed(() => {
    const value = content();
    return value instanceof TemplateRef ? '' : value;
  });
}
