// @ts-nocheck: TypeScript does not know the `loader` attribute yet.
import berthsHtml from '../berths/berths.html' with { loader: 'text' };
import berthsCode from '../berths/berths.ts' with { loader: 'text' };
import declareHtml from '../declare/declare.html' with { loader: 'text' };
import declareCode from '../declare/declare.ts' with { loader: 'text' };
import manifestHtml from '../manifest/manifest.html' with { loader: 'text' };
import manifestCode from '../manifest/manifest.ts' with { loader: 'text' };
import quayHtml from '../quay/quay.html' with { loader: 'text' };
import quayCode from '../quay/quay.ts' with { loader: 'text' };

/** The files of the pages as text, by the address of the page. */
export const SOURCES: Record<string, { html: string; code: string }> = {
  harbour: { html: quayHtml, code: quayCode },
  'harbour/berths': { html: berthsHtml, code: berthsCode },
  'harbour/declare': { html: declareHtml, code: declareCode },
  'harbour/manifest': { html: manifestHtml, code: manifestCode },
};
