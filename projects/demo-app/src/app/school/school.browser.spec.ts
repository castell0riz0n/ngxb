import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../../ngxb/testing/a11y';
import { parkMouse } from '../../../../ngxb/testing/dom';
import { appConfig } from '../app.config';
import { DemoSettings } from '../core/settings';
import { SECTIONS } from './sections';
import { School } from './store';

/** Until what was done is drawn, however busy the computer is. */
async function settle() {
  await TestBed.inject(ApplicationRef).whenStable();
  // Sizes are reported once more than the page is drawn.
  for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
}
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
      expect(all('h1')).toHaveLength(1);
      expect(all('h1')[0].textContent).toContain(title);
      await expect
        .poll(() => document.documentElement.scrollWidth)
        .toBe(document.documentElement.clientWidth);
      await expectAccessible();
      settings.setDir('ltr');
      settings.theme.set('auto');
      await settle();
    });
  });

  it('marks the page in its nav, also in a shared link', async () => {
    await open('school/students?ref=mail');
    const current = all('nav[aria-label=School] [aria-current=page]');
    expect(current.map((link) => link.textContent!.trim())).toEqual(['Students']);
  });

  it('shows people around, also on another page', async () => {
    await open('school');
    await press(/^Nora Lind/);
    await press('Show me around');
    const step = (name: string) => page.getByRole('dialog', { name });
    await expect.element(step('The pages of the school')).toBeVisible();
    await expectAccessible();
    await press('Next');
    await expect.element(step('Find a page or a student')).toBeVisible();
    await press('Next');
    await expect.element(step('Students')).toBeVisible();
    expect(TestBed.inject(Router).url).toBe('/school/students');
    await userEvent.keyboard('{Escape}');
    await expect.element(step('Students')).not.toBeInTheDocument();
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

  it('goes to a student with the shortcut, and only opens its own palette', async () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('Win32');
    const school = await open('school');
    const { name } = school.students()[5];
    await userEvent.keyboard('{Control>}k{/Control}');
    await expect.element(page.getByRole('combobox', { name: 'Commands' })).toHaveFocus();
    await userEvent.keyboard(`${name}{Enter}`);
    await expect.poll(() => TestBed.inject(Router).url).toContain('/school/students?find=');
    await expect
      .poll(() => all('app-school-students tbody tr').map((row) => row.textContent))
      .toEqual([expect.stringContaining(name)]);
    vi.restoreAllMocks();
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

    it('filters with rules', async () => {
      const school = await open('school/students');
      await press('More filters');
      await press('Add a rule');
      await expect.poll(status).toBe('48 of 48 students');
      await userEvent.click(page.getByRole('combobox', { name: 'Value' }));
      await userEvent.click(page.getByRole('option', { name: 'Due' }));
      const due = school.students().filter(({ fees }) => fees === 'Due').length;
      expect(due).toBeGreaterThan(0);
      await expect.poll(status).toBe(`${due} of 48 students`);
      await expectAccessible();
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

    it('lets a teacher remove nobody', async () => {
      const school = await open('school/students');
      await press(/^Nora Lind/);
      await press('See it as a teacher');
      await press(`Open ${school.students()[0].name}`);
      await expect.element(page.getByRole('button', { name: 'Done' })).toBeVisible();
      await expect
        .element(page.getByRole('button', { name: 'Remove from the school' }))
        .not.toBeInTheDocument();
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

  describe('Timetable', () => {
    const cell = (day: number, hour: number) => all(`tbody tr:nth-child(${hour - 7}) td`)[day];
    const subject = (name: string) => page.getByRole('option', { name: new RegExp(name) });

    it('gives a chosen lesson another subject, and takes it back', async () => {
      const school = await open('school/timetable');
      expect(all('tbody tr')).toHaveLength(8);
      const before = cell(0, 8).textContent!;
      await userEvent.click(cell(0, 8));
      await expect.poll(() => cell(0, 8).ariaSelected).toBe('true');
      const free = school.lessons();
      const busy = ['7B', '8A', '8B'].map((group) => free[`${group} 0 8`]);
      const other = ['Mathematics', 'English', 'Science', 'History', 'Art', 'Sport'].find(
        (name) => !busy.includes(name) && !before.includes(name),
      )!;
      await userEvent.click(subject(other));
      await expect.poll(() => cell(0, 8).textContent).toContain(other);
      const taken = busy.find(Boolean)!;
      await expect.element(subject(taken)).toHaveAttribute('aria-disabled', 'true');
      await press('Undo');
      await expect.poll(() => cell(0, 8).textContent).toBe(before);
    });

    it('works with the keys alone', async () => {
      await open('school/timetable');
      all('table [tabindex="0"]')[0].focus();
      await userEvent.keyboard('{ArrowDown}{ArrowRight}');
      await expect.poll(() => document.activeElement).toBe(cell(0, 8));
      await userEvent.keyboard('{Enter}');
      await expect.poll(() => cell(0, 8).ariaSelected).toBe('true');
    });

    it('shows the subjects on a phone once a lesson is chosen', async () => {
      await open('school/timetable', 360);
      await userEvent.click(cell(0, 8));
      const list = document.querySelector('[bsListbox]')!;
      await expect.poll(() => list.getBoundingClientRect().bottom).toBeLessThanOrEqual(900);
    });

    it('changes the class and the week', async () => {
      await open('school/timetable');
      await userEvent.click(page.getByRole('menuitem', { name: 'View' }));
      await userEvent.click(page.getByRole('menuitemradio', { name: 'Class 8B' }));
      await expect.poll(() => all('h1')[0].textContent).toBe('Timetable of 8B');
      expect(all('thead th')[1].textContent).toContain('14 Dec');
      await press('Week after');
      await expect.poll(() => all('thead th')[1].textContent).toContain('21 Dec');
    });
  });

  describe('Enrol', () => {
    const field = (id: string) => document.getElementById(id) as HTMLInputElement;

    const fill = async (id: string, text: string) => {
      // The step before it may still be there.
      await vi.waitFor(() => expect(field(id)).not.toBeNull());
      await userEvent.fill(field(id), text);
    };
    /** With the mouse away: the colours of a button under it are Bootstrap's. */
    const check = async () => {
      await parkMouse();
      await settle();
      await expectAccessible();
    };

    it('says what is missing, and goes there', async () => {
      await open('school/enrol');
      await press('Next');
      await expect.element(page.getByText('Enter the name of the child.')).toBeVisible();
      expect(document.activeElement).toBe(field('child-name'));
      await check();
    });

    it('takes a student in, who then is in the list', async () => {
      const school = await open('school/enrol');
      await fill('child-name', 'Ada Example');
      await fill('born', '2014-05-04');
      await userEvent.keyboard('{Escape}');
      await userEvent.click(field('city'));
      await userEvent.click(page.getByRole('option', { name: 'Isfahan' }));
      await press('Move Robotics');
      await userEvent.keyboard('{Home}{Enter}');
      await press('Next');
      await fill('guardian-name', 'Grace Example');
      await userEvent.click(field('phone'));
      await userEvent.keyboard('442079460123');
      await fill('email', 'grace@example.com');
      await check();
      await press('Next');
      await fill('siblings', '2');
      await expect.element(page.getByText('You pay 10 % less.')).toBeVisible();
      await fill('sheba', 'IR12 ۳');
      await press('Next');
      await expect.element(page.getByText('One of the signs is not right.')).toBeVisible();
      await fill('sheba', all('#sheba-help bdi')[0].textContent!);
      await check();
      await press('Next');
      await fill('password', 'a long password 1');
      await userEvent.click(field('code'));
      await userEvent.keyboard('123456');
      await check();
      await press('Enrol');
      await expect.poll(() => school.students().length).toBe(49);
      await expect.element(page.getByText(/^Ada Example starts in class/)).toBeVisible();
      expect(school.students()[0]).toMatchObject({
        name: 'Ada Example',
        phone: '+44 20 7946 0123',
        number: 'OR-2649',
        clubs: ['Robotics'],
      });
      // The toast can be there before the page is.
      await expect.poll(() => TestBed.inject(Router).url).toBe('/school/students');
    });
  });

  describe('My desk', () => {
    const names = () => all('bs-dashboard-widget').map((widget) => widget.ariaLabel);

    it('is only for reading until she changes it, and then keeps it', async () => {
      await open('school/desk');
      await expect.poll(names).toHaveLength(5);
      expect(all('button[aria-label^=Move]')).toEqual([]);
      await press('Customize');
      await press('Actions for Fees');
      await userEvent.click(page.getByRole('button', { name: 'Remove', exact: true }));
      await press('Done');
      await expect
        .poll(() => Object.values(localStorage).join())
        .toMatch(/"id":"fees"[^}]*"hidden":true/);
    });
  });

  describe('Handbook', () => {
    it('goes to a part, and marks its link', async () => {
      await open('school/handbook');
      const link = page.getByRole('link', { name: 'What we teach' });
      await userEvent.click(link);
      await expect.element(link).toHaveAttribute('aria-current', 'location');
      expect(document.activeElement!.id).toBe('curriculum');
    });

    it('tells about the topic that is chosen in the tree', async () => {
      await open('school/handbook');
      const topic = () => document.querySelector('.topic h3')!.textContent;
      expect(topic()).toBe('Calendars');
      await userEvent.click(page.getByRole('treeitem', { name: 'Geometry' }));
      await expect.poll(topic).toBe('Geometry');
    });

    it('opens one answer at a time', async () => {
      await open('school/handbook');
      await userEvent.click(page.getByText('Is there lunch?'));
      await expect.poll(() => all('details[open]').length).toBe(1);
      expect(all('details[open]')[0].textContent).toContain('Every day from noon');
    });
  });
});
