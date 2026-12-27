import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ɵBsInnerField, ɵisSafeImage, ɵisSafeLink } from '@whiteink/ngxb';
import { completeLink } from './link-form';
import type { BsRichEditorMedia, MediaContext } from './slots';
import type { BsRichEditorLabels } from './types';

let count = 0;

export interface Picture {
  src: string;
  alt: string;
  caption: string;
  href: string | null;
  width: number | null;
  height: number | null;
}

/** Asks for a picture, or for what is said about one. */
@Component({
  selector: 'bs-image-form',
  imports: [NgTemplateOutlet, ɵBsInnerField],
  template: `
    @if (canChoose() && !picture()) {
      <button type="button" class="btn-outline theme-secondary btn-sm" (click)="chosen.emit()">
        {{ labels().chooseFile }}
      </button>
    }
    @if (media(); as media) {
      @if (!picture()) {
        <ng-container
          [ngTemplateOutlet]="media.template"
          [ngTemplateOutletContext]="mediaContext()"
        />
      }
    }
    <label>
      {{ labels().address }}
      <input
        #src
        bsInnerField
        class="form-control form-control-sm"
        type="text"
        inputmode="url"
        dir="ltr"
        autocomplete="off"
        spellcheck="false"
        [class.is-invalid]="wrong() === 'src'"
        [value]="picture()?.src ?? ''"
        [attr.aria-invalid]="wrong() === 'src' || null"
        [attr.aria-describedby]="wrong() === 'src' ? errorId : null"
        (input)="wrong.set(null)"
        (keydown.enter)="apply($event)"
      />
    </label>
    @if (wrong() === 'src') {
      <div class="invalid-feedback d-block" role="alert" [id]="errorId">
        {{ labels().wrongPicture }}
      </div>
    }
    <label>
      {{ labels().alt }}
      <input
        #alt
        bsInnerField
        class="form-control form-control-sm"
        type="text"
        dir="auto"
        autocomplete="off"
        [value]="picture()?.alt ?? ''"
        (keydown.enter)="apply($event)"
      />
    </label>
    <label>
      {{ labels().caption }}
      <input
        #caption
        bsInnerField
        class="form-control form-control-sm"
        type="text"
        dir="auto"
        autocomplete="off"
        [value]="picture()?.caption ?? ''"
        (keydown.enter)="apply($event)"
      />
    </label>
    @if (picture()) {
      <label>
        {{ labels().pictureLink }}
        <input
          #href
          bsInnerField
          class="form-control form-control-sm"
          type="text"
          inputmode="url"
          dir="ltr"
          autocomplete="off"
          spellcheck="false"
          [class.is-invalid]="wrong() === 'href'"
          [value]="picture()?.href ?? ''"
          [attr.aria-invalid]="wrong() === 'href' || null"
          [attr.aria-describedby]="wrong() === 'href' ? errorId : null"
          (input)="wrong.set(null)"
          (keydown.enter)="apply($event)"
        />
      </label>
      @if (wrong() === 'href') {
        <div class="invalid-feedback d-block" role="alert" [id]="errorId">
          {{ labels().wrongAddress }}
        </div>
      }
      <label>
        {{ labels().width }}
        <input
          #width
          bsInnerField
          class="form-control form-control-sm"
          type="number"
          min="1"
          [value]="picture()?.width ?? ''"
          (keydown.enter)="apply($event)"
        />
      </label>
    }
    <div class="buttons">
      <button type="button" class="btn-solid theme-primary btn-sm" (click)="apply($event)">
        {{ picture() ? labels().apply : labels().insert }}
      </button>
      @if (picture()) {
        <button type="button" class="btn-text theme-danger btn-sm" (click)="done.emit(null)">
          {{ labels().removePicture }}
        </button>
      }
    </div>
  `,
  styleUrl: './form.css',
})
export class ImageForm {
  /** The one that is there already. */
  readonly picture = input.required<Picture | null>();
  readonly labels = input.required<BsRichEditorLabels>();
  /** Whether it can be one of the files of this person. */
  readonly canChoose = input.required<boolean>();
  readonly media = input<BsRichEditorMedia>();
  readonly mediaContext = input.required<MediaContext>();
  /** `null` takes the picture away. */
  readonly done = output<Picture | null>();
  readonly chosen = output<void>();

  protected readonly errorId = `bs-image-error-${++count}`;
  protected readonly wrong = signal<'src' | 'href' | null>(null);
  private readonly src = viewChild.required<ElementRef<HTMLInputElement>>('src');
  private readonly alt = viewChild.required<ElementRef<HTMLInputElement>>('alt');
  private readonly caption = viewChild.required<ElementRef<HTMLInputElement>>('caption');
  private readonly href = viewChild<ElementRef<HTMLInputElement>>('href');
  private readonly width = viewChild<ElementRef<HTMLInputElement>>('width');

  constructor() {
    // The popover around it is shown in the same moment, and only then takes the focus.
    afterNextRender(() =>
      setTimeout(() => (this.picture() ? this.alt() : this.src()).nativeElement.select()),
    );
  }

  protected apply(event: Event): void {
    // Enter would send the form around the editor.
    event.preventDefault();
    const src = this.src().nativeElement.value.trim();
    if (!src || !ɵisSafeImage(src)) return this.refuse('src');
    const href = completeLink(this.href()?.nativeElement.value ?? '');
    if (href && !ɵisSafeLink(href)) return this.refuse('href');
    this.done.emit({
      src,
      alt: this.alt().nativeElement.value.trim(),
      caption: this.caption().nativeElement.value.trim(),
      href: href || null,
      ...this.sizeOf(src),
    });
  }

  private refuse(field: 'src' | 'href'): void {
    this.wrong.set(field);
    this[field]()!.nativeElement.focus();
  }

  /** The height follows the width. */
  private sizeOf(src: string): Pick<Picture, 'height' | 'width'> {
    const old = this.picture();
    const width = Math.round(this.width()?.nativeElement.valueAsNumber ?? 0);
    if (!(width > 0)) return { width: null, height: null };
    const ratio = old?.src === src && old.width && old.height ? old.height / old.width : 0;
    return { width, height: ratio ? Math.round(width * ratio) : null };
  }
}
