import { Component, computed, inject, input } from '@angular/core';
import { BsAvatar } from '@whiteink/ngxb/avatar';
import { BsCopyButton } from '@whiteink/ngxb/copy-button';
import { BsActiveDialog, BsDialogDismiss } from '@whiteink/ngxb/dialog';
import { BsJoinPipe } from '@whiteink/ngxb/pipes';
import { BsProgress } from '@whiteink/ngxb/progress';
import { BsCan } from '@whiteink/ngxb/permissions';
import { BsRating } from '@whiteink/ngxb/rating';
import { BsTab, BsTabContent, BsTabList, BsTabPanel } from '@whiteink/ngxb/tab';
import { School } from '../store';

/** One student in a dialog. It closes with 'remove' when they should go. */
@Component({
  selector: 'app-student-details',
  imports: [
    BsAvatar,
    BsCan,
    BsCopyButton,
    BsDialogDismiss,
    BsJoinPipe,
    BsProgress,
    BsRating,
    BsTab,
    BsTabContent,
    BsTabList,
    BsTabPanel,
  ],
  template: `
    <div class="dialog-header">
      <bs-avatar size="lg" [name]="student().name" aria-hidden="true" />
      <h2 class="dialog-title" id="student-name">{{ student().name }}</h2>
      <button type="button" class="btn-close" aria-label="Close" bsDialogDismiss></button>
    </div>
    <div class="dialog-body">
      <div class="nav nav-underline" bsTabList #tabs="bsTabList" aria-label="About the student">
        <button class="nav-link" bsTab="profile">Profile</button>
        <button class="nav-link" bsTab="grades">Grades</button>
        <button class="nav-link" bsTab="attendance">Attendance</button>
      </div>
      <div class="tab-content">
        <div bsTabPanel="profile" [tabList]="tabs" tabindex="0">
          <dl>
            <dt>Number</dt>
            <dd>
              {{ student().number }}
              <bs-copy-button size="xs" aria-label="Copy the number" [text]="student().number" />
            </dd>
            <dt>Class</dt>
            <dd>{{ student().group }}</dd>
            <dt>Guardian</dt>
            <dd>
              {{ student().guardian }},
              <a [href]="'mailto:' + student().email">{{ student().email }}</a>
            </dd>
            <dt>Clubs</dt>
            <dd>{{ (student().clubs | bsJoin) || 'None' }}</dd>
            <dt id="takes-part">Takes part in lessons</dt>
            <dd>
              <bs-rating
                step="0.5"
                clearable
                aria-labelledby="takes-part"
                [value]="student().takesPart"
                (valueChange)="school.change(number(), { takesPart: $event })"
              />
            </dd>
          </dl>
        </div>
        <div bsTabPanel="grades" [tabList]="tabs" tabindex="0">
          <div *bsTabContent class="grades">
            @for (grade of student().grades; track grade.subject) {
              <span>{{ grade.subject }}</span>
              <bs-progress
                label="end"
                [aria-label]="grade.subject"
                [value]="grade.points"
                [formatter]="points"
              />
            } @empty {
              <p>There are no grades yet.</p>
            }
          </div>
        </div>
        <div bsTabPanel="attendance" [tabList]="tabs" tabindex="0">
          @if (student().absences.length) {
            <p>Not here on these days of the last four weeks:</p>
            <ul>
              @for (day of student().absences; track day) {
                <li>
                  <time [attr.datetime]="day">{{ school.print(day, { dateStyle: 'full' }) }}</time>
                </li>
              }
            </ul>
          } @else {
            <p>Here on every day of the last four weeks.</p>
          }
        </div>
      </div>
    </div>
    <div class="dialog-footer">
      <button
        *bsCan="'students.remove'"
        type="button"
        class="btn-text theme-danger"
        (click)="dialog.close('remove')"
      >
        Remove from the school
      </button>
      <button type="button" class="btn-solid theme-primary" bsDialogDismiss>Done</button>
    </div>
  `,
  styles: `
    .dialog-header {
      gap: 0.75rem;
    }
    .tab-content {
      min-block-size: 16rem;
      padding-block-start: 1.25rem;
    }
    dl,
    .grades {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 0.75rem 1.5rem;
      align-items: center;
      margin: 0;
    }
    dt {
      font-weight: 400;
      color: var(--bs-fg-2);
    }
    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
  `,
})
export class StudentDetails {
  readonly number = input.required<string>();
  protected readonly school = inject(School);
  protected readonly dialog = inject<BsActiveDialog<'remove'>>(BsActiveDialog);
  protected readonly student = computed(() =>
    this.school.students().find(({ number }) => number === this.number())!,
  );
  protected readonly points = (value: number) => `${value} of 100`;
}
