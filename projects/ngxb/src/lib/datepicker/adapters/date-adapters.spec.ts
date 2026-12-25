import { TestBed } from '@angular/core/testing';
import { BsCalendarJalali } from '../calendars/jalali';
import {
  BsDateAdapter,
  BsDateCalendarStringAdapter,
  BsDateIsoAdapter,
  BsDateNativeAdapter,
  BsDateStructAdapter,
  BsDateTimestampAdapter,
} from './date-adapters';

const DAY = 2461400; // 2026-12-25, 1405-10-04

describe('date adapters', () => {
  it('uses ISO strings unless another adapter is provided', () => {
    expect(TestBed.inject(BsDateAdapter)).toBeInstanceOf(BsDateIsoAdapter);
  });

  it.each([BsDateNativeAdapter, BsDateTimestampAdapter, BsDateIsoAdapter])(
    'can be replaced by %o',
    (useClass) => {
      TestBed.configureTestingModule({ providers: [{ provide: BsDateAdapter, useClass }] });
      expect(TestBed.inject(BsDateAdapter).constructor).toBe(useClass);
    },
  );

  describe('ISO', () => {
    const adapter = new BsDateIsoAdapter();

    it('reads and writes a date', () => {
      expect(adapter.fromModel('2026-12-25')).toBe(DAY);
      expect(adapter.toModel(DAY)).toBe('2026-12-25');
      expect(adapter.toModel(adapter.fromModel('0099-02-03')!)).toBe('0099-02-03');
    });

    it.each(['2026-12-25T00:00:00Z', '2026-12-25T23:59:59.999+03:30', '2026-12-25 10:00'])(
      'reads the date part of %s',
      (text) => expect(adapter.fromModel(text)).toBe(DAY),
    );

    it.each(['', 'abc', '2026-02-30', '2026-13-01', '2026-1-5', '2026-12-255', null])(
      'returns null for %j',
      (text) => expect(adapter.fromModel(text)).toBeNull(),
    );

    it('returns null for a value of another type', () => {
      expect(adapter.fromModel(5 as unknown as string)).toBeNull();
    });
  });

  describe('native', () => {
    const adapter = new BsDateNativeAdapter();

    it('ignores the time of day', () => {
      expect(adapter.fromModel(new Date(2026, 11, 25))).toBe(DAY);
      expect(adapter.fromModel(new Date(2026, 11, 25, 23, 30))).toBe(DAY);
    });
    it('writes local midnight', () => {
      expect(adapter.toModel(DAY)).toEqual(new Date(2026, 11, 25));
    });
    it('returns null for an invalid or missing date', () => {
      expect(adapter.fromModel(new Date(NaN))).toBeNull();
      expect(adapter.fromModel(null)).toBeNull();
      expect(adapter.fromModel('2026-12-25' as unknown as Date)).toBeNull();
    });
  });

  it('timestamp: matches the native adapter', () => {
    const adapter = new BsDateTimestampAdapter();
    expect(adapter.toModel(DAY)).toBe(new Date(2026, 11, 25).getTime());
    expect(adapter.fromModel(new Date(2026, 11, 25, 23, 30).getTime())).toBe(DAY);
    expect(adapter.fromModel(NaN)).toBeNull();
    expect(adapter.fromModel(null)).toBeNull();
  });

  it('calendar string: is fixed to its calendar', () => {
    const adapter = new BsDateCalendarStringAdapter(BsCalendarJalali);
    expect(adapter.fromModel('1405-10-04')).toBe(DAY);
    expect(adapter.toModel(DAY)).toBe('1405-10-04');
    expect(adapter.fromModel('1404-12-30')).toBeNull();
  });

  it('struct: is fixed to its calendar', () => {
    const adapter = new BsDateStructAdapter(new BsCalendarJalali());
    expect(adapter.fromModel({ year: 1405, month: 10, day: 4 })).toBe(DAY);
    expect(adapter.toModel(DAY)).toEqual({ year: 1405, month: 10, day: 4 });
    expect(adapter.fromModel({ year: 1404, month: 12, day: 30 })).toBeNull();
    expect(adapter.fromModel(null)).toBeNull();
  });
});
