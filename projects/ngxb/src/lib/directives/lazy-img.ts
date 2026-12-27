import {
  afterNextRender,
  computed,
  Directive,
  ElementRef,
  inject,
  input,
  linkedSignal,
  numberAttribute,
} from '@angular/core';

export type BsImageStatus = 'loading' | 'loaded' | 'failed';

/**
 * Loads a picture once people come near it, with the browser’s own `loading="lazy"`, so it also
 * works on a page from a server. Give it a `width` and a `height`, so that nothing moves.
 */
@Directive({
  selector: 'img[bsLazyImg]',
  exportAs: 'bsLazyImg',
  host: {
    loading: 'lazy',
    decoding: 'async',
    '[style.background]': 'background()',
    '[attr.src]': 'src()',
    '(load)': 'onLoad()',
    '(error)': 'onError()',
  },
})
export class BsLazyImg {
  /** The address of the picture. */
  readonly bsLazyImg = input.required<string>();
  /** The address of a small picture that stands there until then. */
  readonly placeholder = input<string>();
  /** The address of a picture for when it cannot be loaded. */
  readonly fallback = input<string>();
  /** How long it takes to appear, in milliseconds. */
  readonly fadeTime = input(300, { transform: (value: unknown) => numberAttribute(value, 300) });

  private readonly host = inject<ElementRef<HTMLImageElement>>(ElementRef).nativeElement;
  private readonly hasFailed = linkedSignal({ source: this.bsLazyImg, computation: () => false });
  protected readonly src = computed(() =>
    this.hasFailed() ? (this.fallback() ?? this.bsLazyImg()) : this.bsLazyImg(),
  );
  private readonly state = linkedSignal<string, BsImageStatus>({
    source: this.bsLazyImg,
    computation: () => 'loading',
  });
  /** `failed` also while the fallback is shown. */
  readonly status = computed(() => (this.hasFailed() ? 'failed' : this.state()));
  protected readonly background = computed(() => {
    const address = this.placeholder();
    if (!address || this.state() !== 'loading') return null;
    const escaped = address.replace(/["\\\n]/g, encodeURIComponent);
    return `url("${escaped}") center / cover no-repeat`;
  });

  constructor() {
    // On a page from a server, it may have come before Angular.
    afterNextRender(() => {
      if (!this.host.complete || !this.host.currentSrc) return;
      if (this.host.naturalWidth) this.state.set('loaded');
      else this.onError();
    });
  }

  protected onLoad(): void {
    if (this.state() === 'loaded') return;
    this.state.set('loaded');
    // Simulated browsers have no animations.
    if (!this.fadeTime() || !this.host.animate) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.host.animate({ opacity: [0, 1] }, { duration: this.fadeTime(), easing: 'ease-out' });
  }

  protected onError(): void {
    this.hasFailed.set(true);
    // A fallback that fails too stays as it is, since its address does not change again.
    if (!this.fallback()) this.state.set('loaded');
  }
}
