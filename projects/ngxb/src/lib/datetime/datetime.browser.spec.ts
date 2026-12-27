import { TestBed } from '@angular/core/testing';
import { BsDateTimeService } from './public-api';

// Chrome gets this wrong by itself, and Node does not, so it has to be tried in a browser.
it.each(['full', 'long', 'medium', 'short'] as const)('writes a %s Hebrew date', (dateStyle) => {
  const options = { locale: 'he', calendar: 'hebrew', dateStyle, useUtc: true } as const;
  const text = TestBed.inject(BsDateTimeService).format('2026-12-27', options);
  expect(text).toContain('טבת');
  expect(text).not.toMatch(/\d{5}|AM/);
});
