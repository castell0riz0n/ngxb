import { Service, Signal, Type } from '@angular/core';
import { BsOpenOptions, ɵActiveTemplate, ɵDialogOpener, ɵDialogRef } from '@whiteink/ngxb';
import { BsActiveDrawer, BsDrawer, BsDrawerConfig } from './drawer';

export interface BsDrawerOptions<C = unknown> extends BsOpenOptions<C>, BsDrawerConfig {
  /** Classes to add to the `<dialog>`. */
  drawerClass?: string;
}

/** A drawer that the service opened. */
export type BsDrawerRef<C = unknown, R = unknown> = ɵDialogRef<C, R>;

/** Opens drawers from code. */
@Service()
export class BsDrawerService extends ɵDialogOpener {
  protected readonly kind = { directive: BsDrawer, token: BsActiveDrawer };
  /** In the order they were opened. */
  readonly openDrawers: Signal<readonly BsDrawerRef[]> = this.openRefs;

  /** Shows a component, or a template, in a new drawer. The `<dialog>` is the component's host. */
  open<C, R = unknown>(component: Type<C>, options?: BsDrawerOptions<C>): BsDrawerRef<C, R>;
  open<R = unknown>(
    template: ɵActiveTemplate<BsActiveDrawer<R>>,
    options?: BsDrawerOptions,
  ): BsDrawerRef<null, R>;
  open<C, R>(
    content: Type<C> | ɵActiveTemplate<BsActiveDrawer<R>>,
    options: BsDrawerOptions<C> = {},
  ): BsDrawerRef<C | null, R> {
    const { placement, scroll, drawerClass } = options;
    return this.show<C, R>(content, options, { placement, scroll }, drawerClass);
  }
}
