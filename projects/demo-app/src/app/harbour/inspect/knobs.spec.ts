import { API as COUNTDOWN } from '../../pages/countdown/api';
import { API as SPARKLINE } from '../../pages/sparkline/api';
import { API as SPLITTER } from '../../pages/splitter/api';
import { API as TABLE } from '../../pages/table/api';
import { API as TIMELINE } from '../../pages/timeline/api';
import { SECTIONS } from '../sections';
import { KNOBS } from './knobs';

const APIS = {
  countdown: COUNTDOWN,
  sparkline: SPARKLINE,
  splitter: SPLITTER,
  table: TABLE,
  timeline: TIMELINE,
};

describe('trying a part', () => {
  it.each(Object.entries(APIS))('%s offers only what the library documents', (part, api) => {
    const { knobs } = KNOBS[part];
    expect(knobs.length).toBeLessThanOrEqual(4);
    expect(SECTIONS.some(({ parts }) => parts.includes(part))).toBe(true);
    const documented = JSON.stringify(api);
    for (const { variable, start, range } of knobs) {
      expect(documented).toContain(variable);
      if (range) {
        expect(Number(start)).toBeGreaterThanOrEqual(range.min);
        expect(Number(start)).toBeLessThanOrEqual(range.max);
      } else {
        expect(start).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it('forgets none', () => {
    expect(Object.keys(KNOBS).sort()).toEqual(Object.keys(APIS).sort());
  });
});
