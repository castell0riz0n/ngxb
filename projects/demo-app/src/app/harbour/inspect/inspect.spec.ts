import { PAGES } from '../../pages';
import { SECTIONS } from '../sections';
import { importOf, markupOf } from './snippet';
import { SOURCES } from './sources';

describe('inspecting the harbour', () => {
  it.each(SECTIONS.map((section) => [section.id, section] as const))(
    '%s has a mark for each part that it imports, and for no other',
    (id, { parts }) => {
      const { html, code } = SOURCES[id];
      const all = (text: string, pattern: RegExp) =>
        [...new Set([...text.matchAll(pattern)].map(([, name]) => name))].sort();
      expect(all(code, /from '@whiteink\/ngxb\/([\w-]+)'/g)).toEqual([...parts].sort());
      expect(all(html, /data-part="([\w-]+)"/g)).toEqual([...parts].sort());
      for (const part of parts) {
        expect(PAGES.map((page) => page.id)).toContain(part);
        expect(importOf(code, part)).toMatch(/^import/);
        const markup = markupOf(html, part);
        const tag = markup.match(/^<([\w-]+)/)?.[1];
        // One element, from its start to its end.
        expect(markup.trimEnd().endsWith(`</${tag}>`) || markup.trimEnd().endsWith('/>')).toBe(
          true,
        );
        expect(markup).not.toContain('data-part');
      }
    },
  );

  it('cuts an element out of a template', () => {
    const html = `<div>\n  <p\n    class="a"\n    data-part="x"\n  >\n    <b data-part="y">1</b>\n  </p>\n</div>`;
    expect(markupOf(html, 'x')).toBe(`<p\n  class="a"\n>\n  <b>1</b>\n</p>`);
    expect(markupOf(html, 'y')).toBe('<b>1</b>');
    expect(markupOf(html, 'z')).toBe('');
  });
});
