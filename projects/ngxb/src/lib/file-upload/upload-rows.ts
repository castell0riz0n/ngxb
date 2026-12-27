import { Component, input, output } from '@angular/core';
import { ɵinjectBsConfig } from '@whiteink/ngxb';
import { BsCircularProgress } from '@whiteink/ngxb/progress';
import { LABELS } from './labels';
import type { BsUploadFile } from './types';

/** Below the text of an editor: the files that are on their way, and what went wrong. */
@Component({
  selector: 'bs-upload-rows',
  imports: [BsCircularProgress],
  template: `
    @if (files().length || messages().length) {
      <ul>
        @for (file of files(); track file.id) {
          @let hasFailed = file.status === 'error';
          <li>
            <bs-circular-progress
              size="20"
              strokeWidth="2.5"
              [value]="file.progress || null"
              [status]="hasFailed ? 'error' : 'active'"
              [aria-label]="file.name"
            >
              <span></span>
            </bs-circular-progress>
            <span class="text" [class.is-error]="hasFailed">
              <bdi>{{ hasFailed ? labels.failed(file.name) : file.name }}</bdi>
            </span>
            @if (hasFailed) {
              <button
                type="button"
                class="btn-icon btn-text theme-secondary btn-sm"
                [title]="labels.retry(file.name)"
                [attr.aria-label]="labels.retry(file.name)"
                (click)="retry.emit(file.id)"
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M12.5 5A5.25 5.25 0 1 0 13.25 8M12.75 2v3.25H9.5" />
                </svg>
              </button>
            }
            @let label = hasFailed ? labels.remove(file.name) : labels.cancel(file.name);
            <button
              type="button"
              class="btn-icon btn-text theme-secondary btn-sm"
              [title]="label"
              [attr.aria-label]="label"
              (click)="leave.emit(file.id)"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg>
            </button>
          </li>
        }
        @for (message of messages(); track $index) {
          <li class="text is-error">
            <bdi>{{ message }}</bdi>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    ul {
      padding: 0.25rem var(--bs-control-padding-x);
      margin: 0;
      font-size: var(--bs-font-size-xs);
      list-style: none;
      border-block-start: 1px solid var(--bs-border-color);
    }
    li {
      display: flex;
      gap: 0.5rem;
      align-items: center;
    }
    .text {
      flex: 1;
      min-inline-size: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .is-error {
      color: var(--bs-danger-fg);
    }
    svg {
      inline-size: 1em;
      block-size: 1em;
      fill: none;
      stroke: currentcolor;
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class ɵBsUploadRows {
  readonly files = input.required<readonly BsUploadFile[]>();
  readonly messages = input<readonly string[]>([]);
  readonly retry = output<string>();
  /** Cancels it, or takes it away. */
  readonly leave = output<string>();
  protected readonly labels = { ...LABELS, ...ɵinjectBsConfig().fileUpload?.labels };
}
