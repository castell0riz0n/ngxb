import { inject, Service, TemplateRef } from '@angular/core';
import { ɵBsBrowser } from '@whiteink/ngxb';

export interface BsPrintOptions {
  /** At the top of the paper, and the name of a PDF. Default is the title of the page. */
  title?: string;
  /** Default is the direction around the element, or that of the page. */
  dir?: 'ltr' | 'rtl';
  /** More CSS, such as `@page { size: A5 }`. */
  styles?: string;
}

/** Prints a part of the page, and leaves the page as it is. */
@Service()
export class BsPrintService {
  private readonly browser = inject(ɵBsBrowser);

  /**
   * Prints an element, a template or HTML with the styles of the page, in light colours. Scripts in
   * the HTML do not run. Done once the dialog of the browser is open or gone.
   */
  async print(
    content: Element | TemplateRef<unknown> | string,
    { title, dir, styles = '' }: BsPrintOptions = {},
  ): Promise<void> {
    if (!this.browser.window) return;
    const { document } = this.browser;
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-same-origin allow-modals');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    // As wide as paper: what is hidden or tiny would not be laid out.
    frame.style.cssText =
      'position: fixed; inset-inline-start: -10000px; inline-size: 210mm; block-size: 297mm; border: 0; visibility: hidden';
    document.body.append(frame);
    try {
      const window = frame.contentWindow!;
      const target = window.document;
      const around = content instanceof Element ? content.closest('[dir]') : null;
      copyAttributes(document.documentElement, target.documentElement);
      target.documentElement.dir =
        dir ?? (around?.getAttribute('dir') || document.documentElement.dir);
      target.documentElement.setAttribute('data-bs-theme', 'light');
      // Not those of an open dialog, which keep the page from scrolling.
      target.documentElement.removeAttribute('class');
      target.documentElement.removeAttribute('style');
      target.title = title ?? document.title;
      const sheets = copyStyles(document, target, styles);
      fill(target, content);
      await Promise.all([
        ...sheets,
        ...Array.from(target.images, (image) => {
          image.loading = 'eager';
          return image.decode().catch(() => {});
        }),
      ]);
      await target.fonts?.ready;
      await printed(window);
    } finally {
      frame.remove();
    }
  }
}

function copyAttributes(from: Element, to: Element): void {
  for (const { name, value } of from.attributes) to.setAttribute(name, value);
}

/** Gives what has to be waited for. */
function copyStyles(from: Document, to: Document, more: string): Promise<unknown>[] {
  const waiting: Promise<unknown>[] = [];
  for (const node of from.querySelectorAll('link[rel~=stylesheet], style')) {
    const copy = to.importNode(node, true);
    if (copy.localName === 'link')
      waiting.push(
        new Promise((resolve) => {
          copy.addEventListener('load', resolve);
          copy.addEventListener('error', resolve);
          // One that is switched off never comes.
          setTimeout(resolve, 5000);
        }),
      );
    to.head.append(copy);
  }
  const own = to.createElement('style');
  const adopted = [...(from.adoptedStyleSheets ?? [])].flatMap((sheet) =>
    [...sheet.cssRules].map((rule) => rule.cssText),
  );
  own.textContent = [...adopted, more].join('\n');
  to.head.append(own);
  return waiting;
}

function fill(target: Document, content: Element | TemplateRef<unknown> | string): void {
  if (typeof content === 'string') {
    target.body.innerHTML = content;
  } else if (content instanceof TemplateRef) {
    const view = content.createEmbeddedView({});
    view.detectChanges();
    for (const node of view.rootNodes as Node[]) target.body.append(target.importNode(node, true));
    view.destroy();
  } else {
    const copy = target.importNode(content, true);
    copyValues(content, copy);
    target.body.append(copy);
  }
}

/** What people have typed and what was drawn is not in the copy of an element. */
function copyValues(from: Element, to: Element): void {
  const selector = 'input, textarea, select, canvas';
  const list = (element: Element) => [
    ...(element.matches(selector) ? [element] : []),
    ...element.querySelectorAll(selector),
  ];
  const copies = list(to);
  list(from).forEach((element, index) => {
    const copy = copies[index];
    if (element.localName === 'canvas') {
      const image = to.ownerDocument.createElement('img');
      try {
        image.src = (element as HTMLCanvasElement).toDataURL();
      } catch {
        // It shows a picture of another origin, which may not be read.
        return;
      }
      image.className = element.className;
      copy.replaceWith(image);
    } else if (element.getAttribute('type') !== 'file') {
      const field = element as HTMLInputElement;
      (copy as HTMLInputElement).value = field.value;
      if ('checked' in field) (copy as HTMLInputElement).checked = field.checked;
    }
  });
}

/** Some browsers wait in `print()`, and others come back at once. */
function printed(window: Window): Promise<void> {
  return new Promise((resolve) => {
    window.addEventListener('afterprint', () => resolve());
    // Not all of them tell.
    setTimeout(resolve, 60_000);
    window.focus();
    window.print();
  });
}
