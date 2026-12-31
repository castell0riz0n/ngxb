import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { BsDateTimeService } from '@whiteink/ngxb/datetime';
import { bsIsIranLandline, bsNormalizePersian } from '@whiteink/ngxb/persian';
import { BS_IRAN_PROVINCES, BS_IRAN_SOLAR_HOLIDAYS, bsIranSolarHolidayDates } from './public-api';

describe('BS_IRAN_PROVINCES', () => {
  it('has all 31, each with codes of its own', () => {
    expect(BS_IRAN_PROVINCES.map(({ code }) => code)).toEqual(
      Array.from({ length: 31 }, (_, i) => `IR-${`${i}`.padStart(2, '0')}`),
    );
    for (const key of ['name', 'nameFa', 'areaCode'] as const) {
      expect(new Set(BS_IRAN_PROVINCES.map((one) => one[key])).size).toBe(31);
    }
    const tehran = { code: 'IR-23', name: 'Tehran', nameFa: 'تهران', areaCode: '021' };
    expect(BS_IRAN_PROVINCES).toContainEqual(tehran);
  });

  it('fits what the checks of the library know', () => {
    for (const { areaCode, nameFa } of BS_IRAN_PROVINCES) {
      expect(bsIsIranLandline(`${areaCode}33445566`), areaCode).toBe(true);
      expect(bsNormalizePersian(nameFa)).toBe(nameFa);
    }
  });
});

describe('bsIranSolarHolidayDates', () => {
  it('gives the days of a year', () => {
    expect(bsIranSolarHolidayDates(1405)).toEqual([
      '2026-03-21',
      '2026-03-22',
      '2026-03-23',
      '2026-03-24',
      '2026-04-01',
      '2026-04-02',
      '2026-06-04',
      '2026-06-05',
      '2027-02-11',
      '2027-03-20',
    ]);
    expect(bsIranSolarHolidayDates(1404)[0]).toBe('2025-03-21');
    expect(bsIranSolarHolidayDates(1403)[0]).toBe('2024-03-20');
    // A leap year, with 30 Esfand.
    expect(bsIranSolarHolidayDates(1403)).toHaveLength(BS_IRAN_SOLAR_HOLIDAYS.length);
    expect(bsIranSolarHolidayDates(1403).at(-1)).toBe('2025-03-20');
  });

  it('gives what the business days take', () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({
          datetime: {
            calendar: 'jalali',
            timeZone: 'Asia/Tehran',
            holidays: bsIranSolarHolidayDates(1405),
          },
        }),
      ],
    });
    const dates = TestBed.inject(BsDateTimeService);
    // Thursday, and then Friday, and Nowruz until Tuesday.
    const next = dates.addBusinessDays('2026-03-19', 1);
    expect(dates.format(next, { dateStyle: 'short', locale: 'en-CA', calendar: 'gregorian' })).toBe(
      '2026-03-25',
    );
  });
});
