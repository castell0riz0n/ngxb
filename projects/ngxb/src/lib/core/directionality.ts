import { isPlatformBrowser } from '@angular/common';
import { DestroyRef, DOCUMENT, inject, PLATFORM_ID, Service, signal } from '@angular/core';
import type { BsDirection } from '../config/config';

/** The page's direction, kept in step with `<html dir>` and `<body dir>`. */
@Service()
export class BsDirectionality {
  private readonly document = inject(DOCUMENT);
  private readonly current = signal<BsDirection>(this.read());
  readonly dir = this.current.asReadonly();

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const observer = new MutationObserver(() => this.current.set(this.read()));
    const options = { attributeFilter: ['dir'] };
    observer.observe(this.document.documentElement, options);
    observer.observe(this.document.body, options);
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  setDir(dir: BsDirection): void {
    this.document.documentElement.dir = dir;
    this.current.set(dir);
  }

  private read(): BsDirection {
    const { documentElement, body } = this.document;
    return (documentElement.dir || body.dir) === 'rtl' ? 'rtl' : 'ltr';
  }
}
