import { Toolbar, ToolbarWidget, ToolbarWidgetGroup } from '@angular/aria/toolbar';
import { afterNextRender, computed, Directive, ElementRef, inject } from '@angular/core';
import { ɵbuttonType } from '@whiteink/ngxb';
import { ɵELEMENT_DIRECTIONALITY } from '@whiteink/ngxb/aria';

/** A row of controls that is one stop of the Tab key. The arrow keys move inside it. */
@Directive({
  selector: '[bsToolbar]',
  exportAs: 'bsToolbar',
  hostDirectives: [
    { directive: Toolbar, inputs: ['orientation', 'wrap', 'disabled', 'softDisabled'] },
  ],
  providers: [ɵELEMENT_DIRECTIONALITY],
  host: {
    class: 'btn-toolbar',
    '[class.flex-column]': "aria.orientation() === 'vertical'",
  },
})
export class BsToolbar {
  protected readonly aria = inject(Toolbar);
}

/** Controls in a toolbar that belong together. */
@Directive({
  selector: '[bsToolbarGroup]',
  hostDirectives: [{ directive: ToolbarWidgetGroup, inputs: ['disabled'] }],
  host: {
    role: 'group',
    '[class.btn-group]': '!isVertical()',
    '[class.btn-group-vertical]': 'isVertical()',
  },
})
export class BsToolbarGroup {
  private readonly toolbar = inject(Toolbar);
  protected readonly isVertical = computed(() => this.toolbar.orientation() === 'vertical');
}

/** One control of a toolbar. */
@Directive({
  selector: '[bsToolbarWidget]',
  hostDirectives: [{ directive: ToolbarWidget, inputs: ['id', 'disabled'] }],
  host: {
    '[attr.type]': 'type',
    '[class.disabled]': 'isDisabled()',
  },
})
export class BsToolbarWidget {
  private readonly aria = inject(ToolbarWidget);
  private readonly group = inject(ToolbarWidgetGroup, { optional: true });
  private readonly toolbar = inject(Toolbar);

  protected readonly type = ɵbuttonType();
  protected readonly isDisabled = computed(
    () => this.aria.disabled() || this.group?.disabled() || this.toolbar.disabled(),
  );

  constructor() {
    const { nativeElement } = inject<ElementRef<HTMLElement>>(ElementRef);
    // A disabled control stays in reach of the keyboard, so the browser would let it be pressed.
    afterNextRender(() =>
      nativeElement.addEventListener(
        'click',
        (event) => {
          if (!this.isDisabled()) return;
          event.preventDefault();
          event.stopImmediatePropagation();
        },
        true,
      ),
    );
  }
}
