import { DOCUMENT, inject, Service } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { BsDirection, BsDirectionality, ɵinjectBsConfig } from '@whiteink/ngxb';
import './config';

/** What is left out stays as it is, and `null` takes it away. */
export interface BsPageMeta {
  title?: string;
  /** For this page only. `null` for the title alone. */
  titleTemplate?: string | null;
  description?: string | null;
  keywords?: string | readonly string[] | null;
  ogTitle?: string | null;
  ogDescription?: string | null;
  /** With `https://` and all: others do not know where your page is. */
  ogImage?: string | null;
  /** The address that counts, when several lead to the same page. */
  canonical?: string | null;
  /** Such as `'noindex, nofollow'`. */
  robots?: string | null;
}

/**
 * What the page says about itself, also on a server. The `title` of a route writes the title again
 * at each navigation, so take one or the other.
 */
@Service()
export class BsTitleMetaService {
  private readonly document = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly directionality = inject(BsDirectionality);
  private readonly template = ɵinjectBsConfig().services?.titleTemplate;

  set(page: BsPageMeta): void {
    if (page.title !== undefined) {
      const { title, titleTemplate = this.template } = page;
      // A function, since `$&` in a title would mean something.
      this.title.setTitle(titleTemplate ? titleTemplate.replace('{title}', () => title) : title);
    }
    const { keywords } = page;
    this.write('name', 'description', page.description);
    this.write('name', 'keywords', typeof keywords === 'object' ? keywords?.join(', ') : keywords);
    if (keywords === null) this.write('name', 'keywords', null);
    this.write('name', 'robots', page.robots);
    this.write('property', 'og:title', page.ogTitle);
    this.write('property', 'og:description', page.ogDescription);
    this.write('property', 'og:image', page.ogImage);
    if (page.canonical !== undefined) this.setCanonical(page.canonical);
  }

  /** Writes `<html lang>`, and with a direction also `<html dir>`. */
  setLang(lang: string, dir?: BsDirection): void {
    this.document.documentElement.lang = lang;
    if (dir) this.directionality.setDir(dir);
  }

  private write(kind: 'name' | 'property', name: string, content?: string | null): void {
    if (content === undefined) return;
    if (content === null) this.meta.removeTag(`${kind}="${name}"`);
    else this.meta.updateTag({ [kind]: name, content });
  }

  private setCanonical(address: string | null): void {
    const { head } = this.document;
    let link = head.querySelector<HTMLLinkElement>('link[rel=canonical]');
    if (address === null) return link?.remove();
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      head.append(link);
    }
    link.setAttribute('href', address);
  }
}
