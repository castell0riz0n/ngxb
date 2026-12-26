// @ts-nocheck: TypeScript does not know the `loader` attribute yet.
import manifestHtml from '../manifest/manifest.html' with { loader: 'text' };
import manifestCode from '../manifest/manifest.ts' with { loader: 'text' };
import quayHtml from '../quay/quay.html' with { loader: 'text' };
import quayCode from '../quay/quay.ts' with { loader: 'text' };

/** The files of the pages as text, by the address of the page. */
export const SOURCES: Record<string, { html: string; code: string }> = {
  harbour: { html: quayHtml, code: quayCode },
  'harbour/manifest': { html: manifestHtml, code: manifestCode },
};
