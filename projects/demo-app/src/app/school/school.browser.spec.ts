import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../../ngxb/testing/a11y';
import { appConfig } from '../app.config';
import { DemoSettings } from '../core/settings';
import { SECTIONS } from './sections';
import { School } from './store';

const settle = (ms = 50) => new Promise((resolve) => setTimeout(resolve, ms));
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const button = (name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
const press = (name: string | RegExp) => userEvent.click(button(name).first());

async function open(id: string, width = 1280) {
  await page.viewport(width, 900);
  TestBed.configureTestingModule({ providers: appConfig.providers });
  const harness = await RouterTestingHarness.create('/' + id);
  await harness.fixture.whenStable();
  await settle();
  return TestBed.inject(School);
}

describe('The school', () => {
  afterEach(() => localStorage.clear());

  describe.each(SECTIONS.map(({ id, title }) => [title, id]))('%s', (title, id) => {
    it.each([
      [360, 'ltr', 'light'],
      [360, 'rtl', 'dark'],
      [1280, 'rtl', 'light'],
      [1280, 'ltr', 'dark'],
    ] as const)('fits %s pixels, %s, %s, and is accessible', async (width, dir, theme) => {
      await open(id, width);
      const settings = TestBed.inject(DemoSettings);
      settings.setDir(dir);
      settings.theme.set(theme);
      await settle();
      expect(all('h1').map((heading) => heading.textContent!.trim())).toEqual([title]);
      expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
      await expectAccessible();
      settings.setDir('ltr');
      settings.theme.set('auto');
      await settle();
    });
  });

  it('marks the page in its nav', async () => {
    await open('school/students');
    const current = all('nav[aria-label=School] [aria-current=page]');
    expect(current.map((link) => link.textContent!.trim())).toEqual(['Students']);
  });

  it('counts the new notices until they are read', async () => {
    await open('school');
    await press('Notices, 2 new');
    await press('Mark all as read');
    await userEvent.click(page.getByRole('dialog').getByRole('button', { name: 'Close' }));
    await expect.element(button('Notices, 0 new')).toBeVisible();
  });

  it('brings the sample data back', async () => {
    const school = await open('school');
    school.remove(school.students()[0]);
    expect(school.students()).toHaveLength(47);
    await press(/^Nora Lind/);
    await press('Bring the sample data back');
    await expect.poll(() => school.students().length).toBe(48);
  });

  describe('Overview', () => {
    it('lists who has to be called until everybody is', async () => {
      const school = await open('school');
      const count = school.missing().length;
      expect(count).toBeGreaterThan(1);
      expect(all('.people li')).toHaveLength(count);
      for (let left = count; left; left--) await press(/^Called the guardian/);
      await expect.element(page.getByText('Everybody is accounted for')).toBeVisible();
    });

    it('loads the attendance of a month', async () => {
      await open('school');
      const values = () => all('.bars [role=progressbar]').map((bar) => bar.ariaValueNow);
      const week = values();
      expect(week).toHaveLength(4);
      // Looks from before the click, which can take as long as the loading.
      const loading = vi.waitFor(() => expect(all('.bars bs-skeleton')).toHaveLength(4), 5000);
      await press('Whole month');
      await loading;
      await expect.poll(() => values().length).toBe(4);
      expect(values()).not.toEqual(week);
    });

    it('prints the day in the chosen calendar', async () => {
      await open('school');
      expect(document.querySelector('.date')!.textContent).toContain('18 December 2026');
      TestBed.inject(DemoSettings).setCalendar('jalali');
      await settle();
      expect(document.querySelector('.date')!.textContent).toContain('27 Azar 1405');
      TestBed.inject(DemoSettings).setCalendar('gregorian');
    });
  });

  describe('Students', () => {
    const status = () => document.querySelector('.found')!.textContent!.trim();

    it('filters, and tells how to see everybody again', async () => {
      await open('school/students');
      expect(status()).toBe('48 of 48 students');
      const search = page.getByRole('searchbox', { name: 'Find a student' });
      await userEvent.fill(search, 'OR-2601');
      await expect.poll(status).toBe('1 of 48 students');
      await userEvent.fill(search, 'nobody');
      await expect.element(page.getByText('No student fits these filters')).toBeVisible();
      await press('Show everybody');
      await expect.poll(status).toBe('48 of 48 students');
    });

    it('opens a student, and removes and restores them', async () => {
      const school = await open('school/students');
      const { name } = school.students()[0];
      await press(`Open ${name}`);
      await userEvent.click(page.getByRole('tab', { name: 'Grades' }));
      await expect.element(page.getByRole('progressbar', { name: 'History' })).toBeVisible();
      await expectAccessible();
      await press('Remove from the school');
      await press('Remove');
      await expect.poll(status).toBe('47 of 47 students');
      await press('Undo');
      await expect.poll(status).toBe('48 of 48 students');
      expect(school.students()[0].name).toBe(name);
    });

    it('shows the telephone number of a guardian', async () => {
      const school = await open('school/students');
      const { guardian, phone } = school.students()[0];
      await press(guardian);
      await expect.element(page.getByRole('link', { name: phone })).toBeVisible();
      await expectAccessible();
    });

    it('has cards with pages on a phone, and the actions in a sheet', async () => {
      const school = await open('school/students', 360);
      expect(all('.cards li')).toHaveLength(8);
      const first = all('.cards .open')[0].textContent;
      await press(/^Actions for/);
      await expect.element(page.getByRole('dialog')).toBeVisible();
      await expectAccessible();
      await press('Remove from the school');
      await press('Remove');
      await expect.poll(() => school.students().length).toBe(47);
      expect(all('.cards .open')[0].textContent).not.toBe(first);
    });
  });
});
