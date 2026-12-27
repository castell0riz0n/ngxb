import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BsAccordionItem } from '@whiteink/ngxb/accordion';
import { BsMarkdown } from '@whiteink/ngxb/markdown';
import { BsScrollSpy, BsScrollSpyLink } from '@whiteink/ngxb/scrollspy';
import { BsSplitter } from '@whiteink/ngxb/splitter';
import { BsTree } from '@whiteink/ngxb/tree';
import { map } from 'rxjs';
import { TEXTS } from './texts';

interface Topic {
  id: string;
  title: string;
  text?: string;
  topics?: Topic[];
}

/** What is good to know: the day, the rules, what is taught, and questions. */
@Component({
  selector: 'app-school-handbook',
  imports: [BsAccordionItem, BsMarkdown, BsScrollSpy, BsScrollSpyLink, BsSplitter, BsTree],
  templateUrl: './handbook.html',
  styleUrl: './handbook.scss',
})
export class Handbook {
  protected readonly parts = [
    { id: 'the-day', title: 'The day' },
    { id: 'absence', title: 'When you cannot come' },
    { id: 'curriculum', title: 'What we teach' },
    { id: 'trips', title: 'Trips' },
    { id: 'questions', title: 'Questions' },
  ];

  protected readonly texts = TEXTS;

  /** Side by side, two parts are too narrow on a phone. */
  protected readonly isNarrow = toSignal(
    inject(BreakpointObserver)
      .observe('(width < 768px)')
      .pipe(map(({ matches }) => matches)),
    { initialValue: false },
  );

  protected readonly topics: Topic[] = [
    {
      id: 'mathematics',
      title: 'Mathematics',
      topics: [
        {
          id: 'numbers',
          title: 'Numbers',
          topics: [
            { id: 'fractions', title: 'Fractions', text: 'Pizzas first, then recipes. Year 7.' },
            { id: 'percent', title: 'Percentages', text: 'With the prices in real shops. Year 7.' },
          ],
        },
        { id: 'geometry', title: 'Geometry', text: 'We measure the hall and draw it. Year 8.' },
      ],
    },
    {
      id: 'science',
      title: 'Science',
      topics: [
        { id: 'plants', title: 'Plants', text: 'In the garden behind the hall. Year 7.' },
        { id: 'electricity', title: 'Electricity', text: 'Lamps, motors and a robot. Year 8.' },
      ],
    },
    {
      id: 'history',
      title: 'History',
      topics: [
        { id: 'town', title: 'Our town', text: 'We ask people who have lived here long. Year 7.' },
        { id: 'calendars', title: 'Calendars', text: 'Why today has four dates. Year 8.' },
      ],
    },
  ];
  protected readonly titleOf = (topic: Topic) => topic.title;
  protected readonly idOf = (topic: Topic) => topic.id;
  protected readonly inside = (topic: Topic) => topic.topics;
  /** Only a topic with a text can be chosen. */
  protected readonly isGroup = (topic: Topic) => !!topic.topics;
  protected readonly chosen = signal<readonly string[]>(['calendars']);
  protected readonly topic = computed(() => {
    const find = (topics: Topic[]): Topic | undefined =>
      topics
        .map((topic) => (topic.id === this.chosen()[0] ? topic : find(topic.topics ?? [])))
        .find(Boolean);
    return find(this.topics);
  });

  protected readonly questions = [
    {
      title: 'Can my child change the class?',
      text: 'Yes, at the start of a term. Talk to both class teachers first.',
    },
    {
      title: 'Is there lunch?',
      text: 'Every day from noon, with a dish without meat. Write allergies in the enrolment.',
    },
    {
      title: 'What happens with lost things?',
      text: 'They wait in the box beside the office. What is left at the end of term is given away.',
    },
    {
      title: 'Who do I call in the evening?',
      text: 'The caretaker, until ten. The number is on the door.',
    },
  ];
}
