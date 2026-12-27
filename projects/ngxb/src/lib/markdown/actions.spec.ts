import { continueList, format, indent, linkTo, TextState } from './actions';

/** `^` stands where the selection begins and ends. */
const read = (text: string): TextState => {
  const start = text.indexOf('^');
  const plain = text.replace('^', '');
  const end = plain.indexOf('^');
  return { text: plain.replace('^', ''), start, end: end < 0 ? start : end };
};
const show = (state: TextState | null) =>
  state &&
  state.text.slice(0, state.start) +
    '^' +
    (state.end > state.start ? state.text.slice(state.start, state.end) + '^' : '') +
    state.text.slice(state.end);

describe('format', () => {
  it.each([
    ['bold', 'a ^b^ c', 'a **^b^** c'],
    ['bold', 'a **^b^** c', 'a ^b^ c'],
    ['bold', 'a ^**b**^ c', 'a ^b^ c'],
    ['bold', 'a *^b^* c', 'a ***^b^*** c'],
    ['bold', 'a ***^b^*** c', 'a *^b^* c'],
    ['bold', 'a^ b ^c', 'a **^b^** c'],
    ['bold', 'one tw^o three', 'one **tw^o** three'],
    ['bold', 'one **tw^o** three', 'one tw^o three'],
    ['bold', 'می‌ر^وم', '**می‌ر^وم**'],
    ['bold', 'a ^', 'a **^**'],
    ['bold', 'a **^**', 'a ^'],
    ['bold', '- ^a\n\n- b^', '- **^a**\n\n- **b^**'],
    ['bold', '- **^a**\n- **b^**', '- ^a\n- b^'],
    ['italic', '^b^', '*^b^*'],
    ['italic', '**^b^**', '***^b^***'],
    ['italic', '***^b^***', '**^b^**'],
    ['italic', '*^b^*', '^b^'],
    ['strike', '^b^', '~~^b^~~'],
    ['strike', '~~^b^~~', '^b^'],
    ['code', '^b^', '`^b^`'],
    ['code', '`^b^`', '^b^'],
    ['code', '^a`b^', '``^a`b^``'],
    ['bulletList', 'a^\nb', '- a^\nb'],
    ['bulletList', '^a\n\n  b^', '^- a\n\n  - b^'],
    ['bulletList', '^- a\n- b^', '^a\nb^'],
    ['bulletList', '^1. a\n2. b^', '^- a\n- b^'],
    ['orderedList', '^a\nb\n\nc^', '^1. a\n2. b\n\n3. c^'],
    ['taskList', '^- a\n- b^', '^- [ ] a\n- [ ] b^'],
    ['taskList', '- [x] a^', 'a^'],
    ['bulletList', '^', '- ^'],
    ['quote', '^a\n\nb^', '^> a\n>\n> b^'],
    ['quote', '^> a\n>\n> b^', '^a\n\nb^'],
    ['link', 'a ^b^', 'a [b](^url^)'],
    ['link', '^https://a.test^', '[^](https://a.test)'],
    ['link', 'a ^', 'a [^](url)'],
    ['image', 'a ^b^', 'a ![b](^url^)'],
    ['rule', 'a^\nb', 'a\n\n---\n\n^b'],
    ['rule', '^', '---\n\n^'],
    ['codeBlock', 'a\n^b^\nc', 'a\n\n```\n^b^\n```\n\nc'],
    ['codeBlock', '^```^', '````\n^```^\n````\n'],
  ] as const)('%s: %s', (tool, before, after) => {
    expect(show(format(read(before), tool))).toBe(after);
  });

  it.each([
    ['a^', 2, '## a^'],
    ['### a^', 2, '## a^'],
    ['## a^', 2, 'a^'],
    ['## a^', 0, 'a^'],
    ['^a\n\nb^', 1, '^# a\n\n# b^'],
  ])('heading: %s, %d', (before, level, after) => {
    expect(show(format(read(before), 'heading', { level }))).toBe(after);
  });

  it('table', () => {
    expect(show(format(read('a^'), 'table', { rows: 2, columns: 2 }))).toBe(
      'a\n\n| ^  |   |\n| --- | --- |\n|   |   |\n|   |   |\n'.replace('^  ', '^  '),
    );
  });
});

describe('continueList', () => {
  it.each([
    ['- a^', '- a\n- ^'],
    ['  * a^', '  * a\n  * ^'],
    ['1. a^', '1. a\n2. ^'],
    ['9) a^', '9) a\n10) ^'],
    ['- [x] a^', '- [x] a\n- [ ] ^'],
    ['> a^', '> a\n> ^'],
    ['> - a^', '> - a\n> - ^'],
    ['- a^b', '- a\n- ^b'],
    ['a\n- ^', 'a\n^'],
    ['> - ^', '^'],
    ['- سلام^', '- سلام\n- ^'],
  ])('%s', (before, after) => expect(show(continueList(read(before)))).toBe(after));

  it.each(['a^', '^- a', '-a^', '**a**^', '---^'])('leaves %s to the browser', (text) =>
    expect(continueList(read(text))).toBeNull(),
  );
});

describe('indent', () => {
  it.each([
    ['- a^', false, '    - a^'],
    ['    - a^', true, '- a^'],
    ['  1. a^', true, '1. a^'],
    ['^- a\n- b^', false, '^    - a\n    - b^'],
    ['- a^', true, '- a^'],
  ])('%s, out: %s', (before, isOut, after) =>
    expect(show(indent(read(before), isOut))).toBe(after),
  );

  it('is only for lists, so that Tab leaves the field elsewhere', () =>
    expect(indent(read('a^'), false)).toBeNull());
});

it('makes a link of an address over a selection', () => {
  expect(show(linkTo(read('^a^'), 'https://a.test/b'))).toBe('[a](https://a.test/b)^');
  expect(linkTo(read('a^'), 'https://a.test')).toBeNull();
  expect(linkTo(read('^a^'), 'b')).toBeNull();
  expect(linkTo(read('^a^'), 'javascript:alert(1)')).toBeNull();
});
