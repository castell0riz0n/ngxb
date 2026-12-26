import { booleanAttribute, computed, Directive, ElementRef, inject, input } from '@angular/core';
import { BsAppearance, injectBsAppearance, ɵbuttonType, ɵinjectBsConfig } from '@whiteink/ngxb';
import { BsFabMenu, BsFabPosition, BsFabScope } from './fab-menu';
import { injectFabStyles } from './fab-styles';

/**
 * A round button that floats over the page. Its colours are those of Bootstrap, such as
 * `btn-solid theme-primary`, and so are `btn-sm` and `btn-lg`. In a `bs-fab-menu`, it opens it.
 */
@Directive({
  selector: 'button[bsFab], a[bsFab]',
  host: {
    class: 'bs-fab',
    '[class.bs-fab-extended]': 'extended()',
    '[attr.type]': 'type',
    '[attr.data-ngxb-place]': 'menu ? null : position()',
    '[attr.data-ngxb-scope]': 'menu ? null : scope()',
    '[attr.data-ngxb-appearance]': 'look()',
    '[attr.aria-haspopup]': 'menu && "menu"',
    '[attr.aria-controls]': 'menu && menu.id',
    '[attr.aria-expanded]': 'isOpen()',
    '(click)': 'menu?.onToggleClick($any($event))',
    '(keydown)': 'menu?.onToggleKeydown($any($event))',
    '(focus)': 'menu?.onToggleFocus()',
    '(pointerenter)': 'menu?.onHover($any($event), true)',
    '(pointerleave)': 'menu?.onHover($any($event), false)',
  },
})
export class BsFab {
  private readonly config = ɵinjectBsConfig().fab ?? {};

  /** In a `bs-fab-menu`, that of the menu counts. */
  readonly position = input<BsFabPosition>(this.config.position ?? 'bottom-end');
  readonly scope = input<BsFabScope>(this.config.scope ?? 'viewport');
  readonly appearance = input<BsAppearance>();
  /** Has a text beside the icon. */
  readonly extended = input(false, { transform: booleanAttribute });

  protected readonly menu = inject(BsFabMenu, { optional: true });
  protected readonly look = injectBsAppearance(this.appearance, 'fab');
  protected readonly type = ɵbuttonType();
  protected readonly isOpen = computed(() => this.menu?.open() ?? null);

  constructor() {
    injectFabStyles();
    if (this.menu) this.menu.toggle = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  }
}
