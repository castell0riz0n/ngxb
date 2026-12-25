import {
  Component,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
  linkedSignal,
  numberAttribute,
} from '@angular/core';
import { ɵinjectBsConfig } from '@whiteink/ngxb';

export type BsAvatarSize = 'xs' | 'sm' | 'lg' | 'xl';
export type BsAvatarStatus = 'online' | 'offline' | 'busy' | 'away';

export interface BsAvatarLabels extends Record<BsAvatarStatus, string> {
  /** For the one that stands for the rest of a group. */
  more: (count: number) => string;
}

export interface BsAvatarConfig {
  labels?: Partial<BsAvatarLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    avatar?: BsAvatarConfig;
  }
}

/** Call in an injection context. */
const injectLabels = (): BsAvatarLabels => ({
  online: 'Online',
  offline: 'Offline',
  busy: 'Busy',
  away: 'Away',
  more: (count) => `${count} more`,
  ...ɵinjectBsConfig().avatar?.labels,
});

/** The first letters of the first and the last name. */
function initials(name: string): string {
  const words = name.split(/\s+/).filter((word) => /[\p{L}\d]/u.test(word));
  const letters = (words.length > 1 ? [words[0], words.at(-1)!] : words).map(
    // With the marks that belong to a letter.
    (word) => word.match(/[\p{L}\d]\p{M}*/u)![0],
  );
  // Keeps the letters of Persian and Arabic from joining into a word.
  return letters.join('\u200c');
}

/** The picture of someone, or the first letters of their name. */
@Component({
  selector: 'bs-avatar',
  template: `
    @if (isPictureShown()) {
      <img class="avatar-img" [src]="src()" [alt]="name()" (error)="isPictureShown.set(false)" />
    } @else {
      <span [attr.role]="name() ? 'img' : null" [attr.aria-label]="name() || null">
        <ng-content>{{ initials() }}</ng-content>
      </span>
    }
    @if (status(); as status) {
      <span class="avatar-status status-{{ status }}">
        <span class="visually-hidden">{{ labels[status] }}</span>
      </span>
    }
  `,
  host: {
    class: 'avatar',
    '[class]': 'shownSize() ? "avatar-" + shownSize() : ""',
    '[class.is-stacked]': '!!group',
    '[class.is-first]': 'group?.avatars()?.[0] === this',
    '[class.is-left-out]': 'isLeftOut()',
  },
  // Bootstrap's own only know left and right.
  styles: `
    .avatar-status {
      right: auto;
      inset-inline-end: calc(var(--bs-avatar-status-border-width) * -1);
    }
    :host(.is-stacked) {
      --bs-avatar-stack-spacing: inherit;
      margin-left: 0;
      margin-inline-start: calc(var(--bs-avatar-size) * var(--bs-avatar-stack-spacing));
    }
    :host(.is-first) {
      margin-inline-start: 0;
    }
  `,
})
export class BsAvatar {
  readonly src = input<string | null>();
  /** Read out for the picture. Leave it out where the name stands beside it. */
  readonly name = input('');
  readonly size = input<BsAvatarSize>();
  readonly status = input<BsAvatarStatus | null>();

  protected readonly group = inject<BsAvatarGroup>(
    forwardRef(() => BsAvatarGroup),
    { optional: true },
  );
  /** Bootstrap's size of a group misses those in a link. */
  protected readonly shownSize = computed(() => this.size() ?? this.group?.size());
  protected readonly labels = injectLabels();
  protected readonly initials = computed(() => initials(this.name()));
  /** Until it turns out that there is none. */
  protected readonly isPictureShown = linkedSignal(() => !!this.src());
  protected readonly isLeftOut = computed(() => !!this.group?.leftOut().includes(this));
}

/** Avatars that lie over each other a little. Each can stand in a link of its own. */
@Component({
  selector: 'bs-avatar-group',
  template: `
    <ng-content />
    @if (leftOut().length; as count) {
      <span class="avatar more">
        <span role="img" dir="ltr" [attr.aria-label]="labels.more(count)">+{{ count }}</span>
      </span>
    }
  `,
  host: { class: 'avatar-stack', '[class]': 'size() ? "avatar-stack-" + size() : ""' },
  styles: `
    :host {
      /* Here, where one setting counts for all. Bootstrap has it on each. */
      --bs-avatar-stack-spacing: -0.3;
      flex-direction: row;
    }
    /* What stands around an avatar, such as a link. */
    :host > ::ng-deep :has(> .avatar) {
      display: flex;
    }
    :host ::ng-deep :is(.is-left-out, :has(> .is-left-out)) {
      display: none;
    }
    .more {
      --bs-avatar-stack-spacing: inherit;
      margin-left: 0;
      margin-inline-start: calc(var(--bs-avatar-size) * var(--bs-avatar-stack-spacing));
    }
  `,
})
export class BsAvatarGroup {
  /** How many to show. One more tells how many are left. */
  readonly max = input(Infinity, {
    transform: (value: unknown) => numberAttribute(value, Infinity),
  });
  readonly size = input<BsAvatarSize>();

  protected readonly labels = injectLabels();
  /** @internal */
  readonly avatars = contentChildren(BsAvatar, { descendants: true });
  /** @internal */
  readonly leftOut = computed(() => this.avatars().slice(this.max()));
}
