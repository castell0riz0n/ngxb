import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BsCopyButton } from '@whiteink/ngxb/copy-button';
import { BsDatepicker } from '@whiteink/ngxb/datepicker';
import { CALENDARS, DemoSettings } from '../core/settings';
import { ANGULAR, BOOTSTRAP, LINKS } from '../layout/links';
import { GROUPS, PAGES, TOOLKIT, WITHOUT_ENTRY } from '../pages';
import { SECTIONS as HARBOUR } from '../harbour/sections';
import { SECTIONS } from '../school/sections';
import { CodeBlock } from '../shared/code-block';
import { printed, SHEETS } from './sheets';

/** What the library is, how to start with it, and what it has. */
@Component({
  selector: 'app-home',
  imports: [BsCopyButton, BsDatepicker, CodeBlock, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  protected readonly links = LINKS;
  protected readonly angular = ANGULAR;
  protected readonly bootstrap = BOOTSTRAP;
  protected readonly groups = GROUPS;
  protected readonly toolkit = TOOLKIT;
  protected readonly school = SECTIONS;
  protected readonly harbour = HARBOUR;
  protected readonly count = PAGES.length - WITHOUT_ENTRY.length;

  protected readonly date = signal<string | null>(today());
  /** The sheet in front, whose calendar the datepicker uses. It starts with the one in the header. */
  protected readonly front = signal(
    SHEETS.find(({ id }) => id === inject(DemoSettings).calendar().id)!,
  );
  protected readonly calendar = computed(() => CALENDARS.find(({ id }) => id === this.front().id)!);
  protected readonly sheets = computed(() =>
    SHEETS.map((sheet) => ({ sheet, text: printed(this.date() ?? today(), sheet.intl) })),
  );

  protected readonly install = `npm install @whiteink/ngxb bootstrap@${BOOTSTRAP}`;
  protected readonly styles = `"styles": ["node_modules/bootstrap/dist/css/bootstrap.min.css", "src/styles.css"]`;
  protected readonly example = `import { Component, signal } from '@angular/core';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';

@Component({
  selector: 'app-departure',
  imports: [BsInputDatepicker],
  template: \`
    <label class="form-label" for="departure">Departure date</label>
    <input class="form-control" id="departure" bsDatepicker [(value)]="date" />
  \`,
})
export class Departure {
  protected readonly date = signal<string | null>('${today()}');
}`;
}

/** Where the person is, not in UTC. */
function today(): string {
  const now = new Date();
  const two = (part: number) => String(part).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}
