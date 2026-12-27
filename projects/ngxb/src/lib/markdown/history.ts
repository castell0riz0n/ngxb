import { computed, signal } from '@angular/core';
import type { TextState } from './actions';

const LIMIT = 200;
const PAUSE = 500;

/**
 * What can be undone. The browser has its own history, which forgets everything as soon as a button
 * changes the text.
 */
export class TextHistory {
  private readonly states = signal<readonly TextState[]>([]);
  private readonly index = signal(0);
  /** When somebody typed last. */
  private typedAt = -Infinity;

  readonly canUndo = computed(() => this.index() > 0);
  readonly canRedo = computed(() => this.index() < this.states().length - 1);

  constructor(first: TextState) {
    this.states.set([first]);
  }

  /** Whether this is the text that it knows. */
  has(text: string): boolean {
    return this.states()[this.index()].text === text;
  }

  /**
   * What stands there before a change. It remembers the selection for an undo. A text that came
   * from elsewhere, such as the form, begins a new history.
   */
  see(state: TextState): void {
    if (this.has(state.text)) {
      this.states.update((states) => states.map((old, i) => (i === this.index() ? state : old)));
      return;
    }
    this.states.set([state]);
    this.index.set(0);
    this.typedAt = -Infinity;
  }

  /** With `typedAt`, it joins what was typed just before. */
  push(state: TextState, typedAt?: number): void {
    const isMore = typedAt !== undefined && typedAt - this.typedAt < PAUSE;
    this.typedAt = typedAt ?? -Infinity;
    const states = this.states().slice(0, this.index() + (isMore ? 0 : 1));
    this.states.set([...states, state].slice(-LIMIT));
    this.index.set(this.states().length - 1);
  }

  undo(): TextState | null {
    return this.go(-1);
  }

  redo(): TextState | null {
    return this.go(1);
  }

  /** Changes every step, for what must not come back. */
  change(change: (state: TextState) => TextState): void {
    this.states.update((states) => states.map(change));
  }

  private go(step: 1 | -1): TextState | null {
    this.typedAt = -Infinity;
    const state = this.states()[this.index() + step];
    if (!state) return null;
    this.index.update((index) => index + step);
    return state;
  }
}
