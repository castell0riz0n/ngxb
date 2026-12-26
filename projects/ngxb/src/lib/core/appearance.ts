import { computed, Directive, inject, InjectionToken, input, Signal } from '@angular/core';
import { ɵinjectBsConfig } from '../config/config';

/**
 * How much of its own look a component has. `elevated` has more of a shadow, `minimal` has no
 * shadow and no background, and `unstyled` only keeps what it needs to work: places, the keyboard, and what it tells screen
 * readers.
 */
export type BsAppearance = 'default' | 'elevated' | 'minimal' | 'unstyled';

/**
 * Gives an appearance to all that is inside. For a component around others, which can change it
 * later: `{ provide: BS_APPEARANCE, useFactory: () => inject(MyCard).appearance }`.
 */
export const BS_APPEARANCE = new InjectionToken<() => BsAppearance | undefined>('BS_APPEARANCE');

type Sections = Record<string, Record<string, unknown> | undefined>;

/**
 * The appearance that counts: the component's own input, then `BS_APPEARANCE`, then `appearance` in
 * the section of the nearest settings, then the one for all. Call in an injection context.
 */
export function injectBsAppearance(
  own: () => BsAppearance | undefined,
  section?: string,
): Signal<BsAppearance> {
  // One that gives an appearance to its contents asks for its own, too.
  const around = inject(BS_APPEARANCE, { optional: true, skipSelf: true });
  const config = ɵinjectBsConfig();
  const ofSection = section && (config as Sections)[section]?.['appearance'];
  const fallback = (ofSection as BsAppearance | undefined) ?? config.appearance ?? 'default';
  return computed(() => own() ?? around?.() ?? fallback);
}

/**
 * A part of a component that people may give classes to. `bsSlot="myCard.header"` takes those of
 * `bsSlotClass`, or else `headerClass` in the section `myCard` of the nearest settings.
 */
@Directive({
  selector: '[bsSlot]',
  host: { '[class]': 'classes()', '[style]': 'bsSlotStyle()', '[attr.data-ngxb-slot]': 'part()' },
})
export class BsSlot {
  /** The section and the part, such as `myCard.header`. */
  readonly bsSlot = input.required<`${string}.${string}`>();
  readonly bsSlotClass = input<string>();
  readonly bsSlotStyle = input<Record<string, string | null>>();

  private readonly config = ɵinjectBsConfig() as Sections;
  protected readonly part = computed(() => this.bsSlot().split('.')[1]);
  protected readonly classes = computed(() => {
    const section = this.config[this.bsSlot().split('.')[0]];
    return this.bsSlotClass() ?? (section?.[`${this.part()}Class`] as string | undefined) ?? '';
  });
}
