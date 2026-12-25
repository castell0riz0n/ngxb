import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Type } from '@angular/core';
import { userEvent } from 'vitest/browser';

/** Friday 25 December 2026, 4 Dey 1405. */
export const TODAY = '2026-12-25';

export function freezeToday(): void {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 25, 12) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });
}

export async function render<T>(host: Type<T>): Promise<ComponentFixture<T>> {
  // Where an earlier test left the mouse, Firefox would let it enter what appears there.
  await userEvent.unhover(document.body);
  const fixture = TestBed.createComponent(host);
  await fixture.whenStable();
  return fixture;
}

const all = <E extends Element = HTMLElement>(selector: string) => [
  ...document.querySelectorAll<E>(selector),
];
const text = (element: Element | null | undefined) =>
  element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

/** What the calendar shows. Days are named by their ISO date, whatever calendar is on screen. */
export const cal = {
  cell: (iso: string) =>
    document.querySelector<HTMLElement>(`[data-vc-date="${iso}"][data-vc-date-month="current"]`)!,
  outsideCell: (iso: string) =>
    document.querySelector<HTMLElement>(
      `[data-vc-date="${iso}"]:not([data-vc-date-month="current"])`,
    )!,
  day: (iso: string) => cal.cell(iso).querySelector('button')!,
  outsideDay: (iso: string) => cal.outsideCell(iso).querySelector('button')!,
  headings: () => all('[data-vc-header="content"]').map(text),
  heading: () => cal.headings()[0],
  button: (part: 'month' | 'year', column = 0) =>
    all<HTMLButtonElement>(`[data-vc="${part}"]`)[column],
  arrow: (way: 'prev' | 'next') =>
    document.querySelector<HTMLButtonElement>(`[data-vc-arrow="${way}"]`)!,
  months: () => all<HTMLButtonElement>('[data-vc-months-month]'),
  years: () => all<HTMLButtonElement>('[data-vc-years-year]'),
  status: () => text(document.querySelector('[data-vc="calendar"] [role="status"]')),
  /** ISO dates in the visible months whose cell carries the attribute, with its value. */
  marked: (attribute: string) =>
    all(`[data-vc-date-month="current"][${attribute}]`).map((cell) => {
      const value = cell.getAttribute(attribute);
      return cell.getAttribute('data-vc-date') + (value ? ` ${value}` : '');
    }),
};
