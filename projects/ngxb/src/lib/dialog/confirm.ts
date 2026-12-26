import { Component, computed, inject, input } from '@angular/core';
import { ɵinjectBsConfig } from '@whiteink/ngxb';
import { BsActiveDialog, BsConfirmClasses, BsDialogSize } from './dialog';

export interface BsConfirmOptions extends BsConfirmClasses {
  title: string;
  /** Text, never HTML. */
  message?: string;
  /** Default: `labels.confirm` of the settings. */
  confirmText?: string;
  /** Default: `labels.cancel` of the settings. */
  cancelText?: string;
  /** The color of the confirm button. Default `'primary'`. */
  variant?: string;
  size?: BsDialogSize;
  /** Classes to add to the `<dialog>`. */
  dialogClass?: string;
  /** The button that Enter presses. Default: `'cancel'` with `variant: 'danger'`, else `'confirm'`. */
  focus?: 'confirm' | 'cancel';
}

let count = 0;

/** What `BsDialogService.confirm` shows. */
@Component({
  selector: 'ng-component',
  template: `
    <div class="dialog-header" [class]="options().headerClass ?? settings.headerClass">
      <h2 class="dialog-title" [id]="id + '-title'">{{ options().title }}</h2>
    </div>
    @if (options().message; as message) {
      <div
        class="dialog-body"
        [class]="options().bodyClass ?? settings.bodyClass"
        [id]="id + '-message'"
        [textContent]="message"
      ></div>
    }
    <div class="dialog-footer" [class]="options().footerClass ?? settings.footerClass">
      <button
        type="button"
        class="btn-outline theme-secondary"
        [attr.autofocus]="focus() === 'cancel' ? '' : null"
        (click)="dialog.close(false)"
      >
        {{ options().cancelText ?? labels.cancel ?? 'Cancel' }}
      </button>
      <button
        type="button"
        [class]="'btn-solid theme-' + (options().variant ?? 'primary')"
        [attr.autofocus]="focus() === 'confirm' ? '' : null"
        (click)="dialog.close(true)"
      >
        {{ options().confirmText ?? labels.confirm ?? 'OK' }}
      </button>
    </div>
  `,
  host: {
    role: 'alertdialog',
    '[attr.aria-labelledby]': 'id + "-title"',
    '[attr.aria-describedby]': 'options().message ? id + "-message" : null',
  },
})
export class ConfirmDialog {
  readonly options = input.required<BsConfirmOptions>();
  protected readonly id = `bs-confirm-${count++}`;
  protected readonly settings = ɵinjectBsConfig().dialog ?? {};
  protected readonly labels = this.settings.labels ?? {};
  protected readonly dialog = inject<BsActiveDialog<boolean>>(BsActiveDialog);
  protected readonly focus = computed(
    () => this.options().focus ?? (this.options().variant === 'danger' ? 'cancel' : 'confirm'),
  );
}
