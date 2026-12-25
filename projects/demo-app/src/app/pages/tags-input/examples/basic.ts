import { Component, signal } from '@angular/core';
import { BsTagsInput } from '@whiteink/ngxb/tags-input';

@Component({
  selector: 'app-basic-example',
  imports: [BsTagsInput],
  template: `
    <label class="form-label" for="tags">Tags</label>
    <bs-tags-input inputId="tags" clearable placeholder="Add a tag" [(value)]="tags" />
  `,
})
export class BasicExample {
  protected readonly tags = signal(['invoice', '2026']);
}
