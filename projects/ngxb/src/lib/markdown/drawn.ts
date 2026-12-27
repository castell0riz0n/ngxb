import { NgComponentOutlet } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  Directive,
  input,
  isDevMode,
  linkedSignal,
  Signal,
} from '@angular/core';
import { ɵinjectBsConfig } from '@whiteink/ngxb';
import { BsCopyButton } from '@whiteink/ngxb/copy-button';
import type { MarkdownNode } from './parse';
import type { BsMarkdownDrawn } from './types';

/** `Extract` leaves out those that several types share. */
export type Kind<T extends MarkdownNode['type'], N = MarkdownNode> = N extends MarkdownNode
  ? T extends N['type']
    ? N
    : never
  : never;

/** Says which kind of node a template draws, so that Angular can check it. */
@Directive({ selector: 'ng-template[bsKind]' })
export class MarkdownKind<T extends MarkdownNode['type']> {
  readonly bsKind = input.required<T>();

  static ngTemplateContextGuard<T extends MarkdownNode['type']>(
    _: MarkdownKind<T>,
    context: unknown,
  ): context is { $implicit: Kind<T> } {
    return true;
  }
}

const isPromise = <T>(value: T | Promise<T>): value is Promise<T> =>
  typeof (value as Promise<T> | null)?.then === 'function';

/**
 * What a function of the app gives, now or later. What comes later is only awaited in the browser,
 * so that a page from a server is the same as the first one here. Call in an injection context.
 */
function drawnBy(
  draw: () => BsMarkdownDrawn | null | undefined | Promise<BsMarkdownDrawn | null>,
): Signal<BsMarkdownDrawn | null> {
  // It is often about the language: a highlighter throws for one that it does not know.
  const warn = (error: unknown): null => {
    if (isDevMode()) console.warn('bs-markdown: shown as plain text, because of', error);
    return null;
  };
  const result = computed(() => {
    try {
      return draw() ?? null;
    } catch (error) {
      return warn(error);
    }
  });
  const drawn = linkedSignal<BsMarkdownDrawn | null>(() => {
    const value = result();
    return isPromise(value) ? null : value;
  });
  afterRenderEffect((onCleanup) => {
    const value = result();
    if (!isPromise(value)) return;
    let isWanted = true;
    onCleanup(() => (isWanted = false));
    value.catch(warn).then((late) => {
      if (isWanted) drawn.set(late);
    });
  });
  return drawn.asReadonly();
}

/** Code between three backticks. */
@Component({
  selector: 'bs-markdown-code',
  imports: [BsCopyButton, NgComponentOutlet],
  template: `
    @if (block(); as component) {
      <ng-container [ngComponentOutlet]="component" [ngComponentOutletInputs]="inputs()" />
    } @else {
      @if (copyLabel() || (hasBadge() && lang())) {
        <div class="head">
          @if (hasBadge()) {
            <span class="lang">{{ lang() }}</span>
          }
          @if (copyLabel(); as label) {
            <bs-copy-button size="sm" [text]="code()" [aria-label]="label" />
          }
        </div>
      }
      @if (drawn(); as html) {
        <pre tabindex="0"><code [class]="name()" [innerHTML]="html"></code></pre>
      } @else {
        <pre tabindex="0"><code [class]="name()" [textContent]="code()"></code></pre>
      }
    }
  `,
  host: { '[attr.dir]': "block() ? null : 'ltr'", '[class.block]': '!!block()' },
  styles: `
    :host {
      display: block;
    }
    :host(:not(.block)) {
      overflow: hidden;
      text-align: start;
      background: var(--ngxb-markdown-code-bg, var(--bs-bg-1));
      border-radius: var(--bs-radius-5);
    }
    .head {
      display: flex;
      align-items: center;
      min-block-size: 2rem;
      padding-inline: 1rem 0.25rem;
      margin-block-end: -0.5rem;
    }
    .lang {
      font-size: var(--bs-font-size-xs);
      color: var(--bs-fg-2);
    }
    bs-copy-button {
      margin-inline-start: auto;
    }
    pre {
      padding: 0.75rem 1rem;
      margin: 0;
      overflow: auto;
    }
    pre:focus-visible {
      outline-offset: -2px;
    }
    pre code {
      color: var(--bs-fg-body);
    }
    @media print {
      bs-copy-button {
        display: none;
      }
      pre {
        white-space: pre-wrap;
      }
    }
  `,
})
export class MarkdownCode {
  readonly code = input.required<string>();
  readonly lang = input.required<string>();
  readonly hasBadge = input.required<boolean>();
  /** Without one, there is no button. */
  readonly copyLabel = input.required<string | null>();

  private readonly config = ɵinjectBsConfig().markdown ?? {};
  protected readonly block = computed(() => {
    const { blocks = {} } = this.config;
    return Object.hasOwn(blocks, this.lang()) ? blocks[this.lang()] : null;
  });
  protected readonly name = computed(() => (this.lang() ? `language-${this.lang()}` : ''));
  protected readonly inputs = computed(() => ({ code: this.code(), lang: this.lang() }));
  protected readonly drawn = drawnBy(() =>
    this.block() || !this.lang() ? null : this.config.highlight?.(this.code(), this.lang()),
  );
}

/** A formula. What was typed stands there until it is drawn. */
@Component({
  selector: 'bs-markdown-math',
  template: `
    @if (drawn(); as html) {
      <span [innerHTML]="html"></span>
    } @else {
      <code>{{ tex() }}</code>
    }
  `,
  host: { dir: 'ltr', '[class.block]': 'isBlock()' },
  styles: `
    :host {
      display: inline-block;
      max-inline-size: 100%;
    }
    :host(.block) {
      display: block;
      overflow: auto hidden;
      text-align: center;
    }
  `,
})
export class MarkdownMath {
  readonly tex = input.required<string>();
  readonly isBlock = input.required<boolean>();
  private readonly draw = ɵinjectBsConfig().markdown?.math;
  protected readonly drawn = drawnBy(() => this.draw?.(this.tex(), this.isBlock()));
}
