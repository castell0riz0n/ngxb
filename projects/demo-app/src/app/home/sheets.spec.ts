import { printed, SHEETS } from './sheets';

describe('printed', () => {
  it.each([
    ['gregorian', { month: 'December 2026', day: '25', name: 'Friday' }],
    ['jalali', { month: 'دی ۱۴۰۵', day: '۴', name: 'جمعه' }],
    ['hijri', { month: 'رجب ١٤٤٨', day: '١٥', name: 'الجمعة' }],
    ['hebrew', { month: 'טבת 5787', day: '15', name: 'יום שישי' }],
  ])('names the same day in the %s calendar', (id, expected) => {
    expect(printed('2026-12-25', SHEETS.find((sheet) => sheet.id === id)!.intl)).toEqual(expected);
  });
});
