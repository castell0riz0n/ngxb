import { TimeText, toMinutes, toValue } from './time-text';

const english = new TimeText('en-US');
const at = (hours: number, minutes = 0) => hours * 60 + minutes;

describe('a time as text', () => {
  it.each([
    ['9', at(9)],
    ['09', at(9)],
    ['930', at(9, 30)],
    ['0930', at(9, 30)],
    ['2130', at(21, 30)],
    ['9:30', at(9, 30)],
    [' 21 : 30 ', at(21, 30)],
    ['21.30', at(21, 30)],
    ['9h30', at(9, 30)],
    ['9h', at(9)],
    ['9:', at(9)],
    ['0:05', at(0, 5)],
    ['9 pm', at(21)],
    ['9:30 P.M.', at(21, 30)],
    ['9:30p', at(21, 30)],
    ['12 am', 0],
    ['12:15 pm', at(12, 15)],
    ['۹:۳۰', at(9, 30)],
    ['٢١:٣٠', at(21, 30)],
  ])('reads %s', (text, minutes) => {
    expect(english.read(text)).toBe(minutes);
  });

  it.each([
    '',
    'noon',
    '24:00',
    '9:60',
    '9:3',
    '13 pm',
    '0 am',
    '12345',
    '9:30 x',
    '9:30:10',
    '-9',
  ])('does not read "%s"', (text) => {
    expect(english.read(text)).toBeNull();
  });

  it.each(['en-US', 'en-GB', 'de-DE', 'fa-IR', 'ar-EG', 'he-IL', 'ko-KR', 'el-GR'])(
    'reads everything that it writes in %s',
    (locale) => {
      for (const cycle of [undefined, 'h12', 'h23'] as const) {
        const time = new TimeText(locale, cycle);
        for (let minutes = 0; minutes < at(24); minutes += 7) {
          expect(time.read(time.write(minutes))).toBe(minutes);
        }
      }
    },
  );

  it('writes as the language does', () => {
    expect(english.write(at(21, 5))).toBe('9:05 PM');
    expect(new TimeText('en-US', 'h23').write(at(9, 5))).toBe('09:05');
    expect(new TimeText('es-ES').write(at(9, 5))).toBe('09:05');
    expect(new TimeText('fa-IR').write(at(21, 5))).toBe('۲۱:۰۵');
  });

  it('has a value of hours and minutes', () => {
    expect(toValue(at(9, 5))).toBe('09:05');
    expect(toMinutes('09:05')).toBe(at(9, 5));
    expect(toMinutes('09:05:59')).toBe(at(9, 5));
    expect([null, undefined, '', '9:05', '24:00', '09:60'].map(toMinutes)).toEqual(
      Array(6).fill(null),
    );
  });
});
