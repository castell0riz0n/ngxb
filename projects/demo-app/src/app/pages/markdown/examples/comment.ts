import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BsMarkdown, BsMarkdownEditor } from '@whiteink/ngxb/markdown';

@Component({
  selector: 'app-markdown-comment-example',
  imports: [BsMarkdown, BsMarkdownEditor, ReactiveFormsModule],
  template: `
    @for (comment of comments(); track $index) {
      <bs-markdown class="mb-3" [value]="comment" [idPrefix]="'comment-' + $index + '-'" />
    }
    <form novalidate (submit)="$event.preventDefault(); send()">
      <label class="form-label" for="comment">Your comment</label>
      <bs-markdown-editor
        inputId="comment"
        toolbar="minimal"
        autoResize
        minHeight="6rem"
        maxHeight="20rem"
        aria-describedby="comment-error"
        [statusBar]="false"
        [formControl]="control"
        [showInvalid]="control.invalid && control.touched"
      />
      <div
        class="invalid-feedback"
        id="comment-error"
        [class.d-block]="control.invalid && control.touched"
      >
        {{ control.invalid && control.touched ? 'Write something first.' : '' }}
      </div>
      <button class="btn-solid theme-primary mt-3">Send</button>
    </form>
  `,
})
export class CommentExample {
  protected readonly comments = signal(['Works for me with `npm ci`. **Thank you!**']);
  protected readonly control = new FormControl('', {
    nonNullable: true,
    validators: Validators.required,
  });

  protected send(): void {
    this.control.markAsTouched();
    if (this.control.invalid) return;
    this.comments.update((comments) => [...comments, this.control.value]);
    this.control.reset();
  }
}
