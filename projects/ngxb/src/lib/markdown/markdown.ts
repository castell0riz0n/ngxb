import { NgTemplateOutlet, PlatformLocation } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { SafeHtml } from '@angular/platform-browser';
import { ɵActiveTemplate, ɵBsInnerField, ɵinjectBsConfig } from '@whiteink/ngxb';
import { BsActiveDialog, BsDialogService } from '@whiteink/ngxb/dialog';
import { MarkdownCode, MarkdownMath } from './drawn';
import { LABELS } from './labels';
import { MarkdownNode, parseMarkdown } from './parse';
import type {
  BsMarkdownCallout,
  BsMarkdownDir,
  BsMarkdownHeading,
  BsMarkdownHtml,
  BsMarkdownLabels,
} from './types';

type Kind<T extends MarkdownNode['type']> = Extract<MarkdownNode, { type: T }>;

let count = 0;

const decode = (text: string): string => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/**
 * Draws Markdown, also that of people whom you do not know: with tables, tasks, callouts and code.
 * Each paragraph finds its own direction.
 */
@Component({
  selector: 'bs-markdown',
  exportAs: 'bsMarkdown',
  imports: [ɵBsInnerField, MarkdownCode, MarkdownMath, NgTemplateOutlet],
  templateUrl: './markdown.html',
  styleUrl: './markdown.css',
  host: { '[attr.dir]': "dir() === 'auto' ? null : dir()" },
})
export class BsMarkdown {
  /** Not `required`: a table of contents above it asks for `toc` before this has a value. */
  readonly value = input<string | null | undefined>('');
  /** With `'auto'`, the first letter of each paragraph, list and table says where it begins. */
  readonly dir = input<BsMarkdownDir>('auto');
  /** What happens to HTML in the text. */
  readonly html = input<BsMarkdownHtml>('escape');
  /**
   * Cleans HTML in the text in your own way, with `html="sanitize"`. Angular sanitizes the `string`
   * that it gives once more. For `SafeHtml` you answer yourself.
   */
  readonly sanitizer = input<(html: string) => string | SafeHtml>();
  /** A button on code that copies it. */
  readonly copyCode = input(true, { transform: booleanAttribute });
  /** The language above the code. */
  readonly languageBadge = input(true, { transform: booleanAttribute });
  /** A link beside each heading that leads to it. */
  readonly anchors = input(true, { transform: booleanAttribute });
  /** A press on a picture shows it in a dialog. */
  readonly zoomImages = input(false, { transform: booleanAttribute });
  /** The end of a line is one in the text, too. */
  readonly breaks = input(false, { transform: booleanAttribute });
  /** Before the `id` of each heading, so that a text cannot take one of the page. */
  readonly idPrefix = input('');

  protected readonly config = ɵinjectBsConfig().markdown ?? {};
  /** `'_blank'` opens links to other sites in a new tab. */
  readonly linkTarget = input<'_blank' | undefined>(this.config.linkTarget);

  /** The headings, at first and whenever they change. */
  readonly tocChange = output<BsMarkdownHeading[]>();

  protected readonly parsed = computed(() =>
    parseMarkdown(this.value() ?? '', {
      html: this.html(),
      breaks: this.breaks(),
      math: !!this.config.math,
      idPrefix: this.idPrefix(),
    }),
  );
  /** The headings. */
  readonly toc = computed(() => this.parsed().toc, {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });

  protected readonly labels: BsMarkdownLabels = {
    ...LABELS,
    ...this.config.labels,
    callouts: { ...LABELS.callouts, ...this.config.labels?.callouts },
  };
  protected readonly themes: Record<BsMarkdownCallout, string> = {
    note: 'theme-primary',
    tip: 'theme-success',
    important: 'theme-accent',
    warning: 'theme-warning',
    caution: 'theme-danger',
  };
  protected readonly auto = computed(() => (this.dir() === 'auto' ? 'auto' : null));
  private readonly location = inject(PlatformLocation);
  /** With a `<base href>`, `#a` alone would lead to another page. */
  protected readonly path = computed(() => {
    this.parsed();
    return this.location.pathname + this.location.search;
  });

  private readonly dialogs = inject(BsDialogService);
  private readonly zoomed = viewChild.required<ɵActiveTemplate<BsActiveDialog>>('zoomed');
  protected readonly zoomId = `bs-markdown-zoom-${++count}`;
  /** The one in the dialog. */
  protected readonly picture = signal<Kind<'image'> | null>(null);

  // What a template is given has no type.
  protected readonly nodesOf = (given: unknown) => given as MarkdownNode[];
  protected readonly itemsOf = (given: unknown) => (given as Kind<'list'>).items;

  constructor() {
    effect(() => {
      const toc = this.toc();
      untracked(() => this.tocChange.emit(toc));
    });
  }

  protected sideOf(direction: 'ltr' | 'rtl' | null): string | null {
    return this.auto() && direction;
  }

  protected mixed({ isMixed }: Kind<'list'>): string | null {
    return this.auto() && isMixed ? '' : null;
  }

  protected clean(html: string): string | SafeHtml {
    return this.sanitizer()?.(html) ?? html;
  }

  protected addressOf(href: string): string {
    if (!href.startsWith('#')) return href;
    const id = decode(href.slice(1));
    const own = this.idPrefix() + id;
    return `${this.path()}#${this.toc().some((heading) => heading.id === own) ? own : id}`;
  }

  protected targetOf(href: string): string | null {
    return (/^(https?:)?\/\//i.test(href) && this.linkTarget()) || null;
  }

  protected zoom(image: Kind<'image'>): void {
    this.picture.set(image);
    this.dialogs.open(this.zoomed(), { size: 'lg', ariaLabelledBy: this.zoomId });
  }
}
