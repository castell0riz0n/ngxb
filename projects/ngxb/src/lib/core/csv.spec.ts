import { ɵwriteCsv as writeCsv } from './csv';

describe('writeCsv', () => {
  it.each<[unknown, string]>([
    ['Yazd', 'Yazd'],
    ['یزد', 'یزد'],
    [1700.5, '1700.5'],
    [-5, '-5'],
    [false, 'false'],
    [null, ''],
    [undefined, ''],
    [new Date(Date.UTC(2026, 11, 26)), '2026-12-26T00:00:00.000Z'],
    [new Date(NaN), ''],
    ['a,b', '"a,b"'],
    ['say "hi"', '"say ""hi"""'],
    ['two\nlines', '"two\nlines"'],
    // What a spreadsheet would run.
    ['=1+1', "'=1+1"],
    ['+1', "'+1"],
    ['-1', "'-1"],
    ['@SUM(A1)', "'@SUM(A1)"],
    [['=1', 'a'], `"'=1,a"`],
    ['\t=1', "'\t=1"],
    ['\r=1', `"'\r=1"`],
    ['=HYPERLINK("x","y")', `"'=HYPERLINK(""x"",""y"")"`],
  ])('writes %j as %j', (value, text) => expect(writeCsv([[value]])).toBe(text));

  it('puts CRLF between the lines, and none at the end', () => {
    expect(
      writeCsv([
        ['a', 1],
        ['b', 2],
      ]),
    ).toBe('a,1\r\nb,2');
    expect(writeCsv([])).toBe('');
  });

  it('quotes the delimiter that is in use', () =>
    expect(writeCsv([['a;b', 'c,d']], ';')).toBe('"a;b";c,d'));
});
