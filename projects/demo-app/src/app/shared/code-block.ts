import { Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import hljs from 'highlight.js/lib/core';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';

// The TypeScript grammar colours templates as HTML when it knows that language.
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('typescript', typescript);

@Component({
  selector: 'app-code-block',
  template: `
    <button type="button" class="btn-outline btn-sm theme-secondary" (click)="copy()">
      <i class="bi bi-copy" aria-hidden="true"></i> {{ message() || 'Copy' }}
    </button>
    <span class="visually-hidden" role="status">{{ message() }}</span>
    <pre tabindex="0" dir="ltr"><code [innerHTML]="html()"></code></pre>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    button {
      position: absolute;
      inset-block-start: 0.5rem;
      inset-inline-end: 0.5rem;
    }
    pre {
      padding: 1rem;
      padding-block-start: 3rem;
      margin: 0;
      overflow: auto;
      font-size: 0.8125rem;
      background: var(--bs-bg-1);
      border-radius: var(--bs-radius-5);
    }
  `,
})
export class CodeBlock {
  readonly code = input.required<string>();
  protected readonly message = signal('');
  private readonly sanitizer = inject(DomSanitizer);
  // Our own files, escaped by the highlighter.
  protected readonly html = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      hljs.highlight(this.code(), { language: 'typescript' }).value,
    ),
  );

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.code());
      this.message.set('Copied');
    } catch {
      this.message.set('Could not copy');
    }
    setTimeout(() => this.message.set(''), 2000);
  }
}
