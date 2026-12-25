import { Component, signal } from '@angular/core';
import { BsTagsInput } from '@whiteink/ngxb/tags-input';

@Component({
  selector: 'app-suggestions-example',
  imports: [BsTagsInput],
  template: `
    <label class="form-label" for="skills">Skills, up to four</label>
    <bs-tags-input
      inputId="skills"
      maxItems="4"
      placeholder="Add a skill"
      [options]="skills"
      [(value)]="chosen"
    />
  `,
})
export class SuggestionsExample {
  protected readonly skills = ['Accounting', 'Design', 'Marketing', 'Photography', 'Writing'];
  protected readonly chosen = signal<string[]>(['Design']);
}
