import {
  afterRenderEffect,
  Component,
  computed,
  DOCUMENT,
  inject,
  input,
  linkedSignal,
  model,
  resource,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { BsDrawer, BsDrawerDismiss } from '@whiteink/ngxb/drawer';
import { BsRange } from '@whiteink/ngxb/range';
import { BsSkeleton } from '@whiteink/ngxb/skeleton';
import { PageLink, PAGES } from '../../pages';
import { ApiTable, ApiTables } from '../../shared/api-tables';
import { CodeBlock } from '../../shared/code-block';
import { Knob, KNOBS } from './knobs';
import { importOf, markupOf } from './snippet';

/** What a part of the page is: its import, its markup on this page, and what can be changed. */
@Component({
  selector: 'app-part-drawer',
  imports: [ApiTables, BsDrawer, BsDrawerDismiss, BsRange, BsSkeleton, CodeBlock, RouterLink],
  template: `
    <dialog
      bsDrawer
      placement="end"
      scroll
      backdrop="false"
      aria-labelledby="part-title"
      [open]="!!part()"
      (openChange)="$event || part.set('')"
    >
      <div class="drawer-header">
        <h2 class="drawer-title" id="part-title">{{ page()?.title }}</h2>
        <button type="button" class="btn-close" aria-label="Close" bsDrawerDismiss></button>
      </div>
      <div class="drawer-body">
        @if (knobs(); as knobs) {
          <fieldset class="try">
            <legend>Try it on this page</legend>
            @for (knob of knobs.knobs; track knob.variable) {
              <label>
                {{ knob.name }}
                @if (knob.range; as range) {
                  <input
                    type="range"
                    class="form-range"
                    bsRange
                    [min]="range.min"
                    [max]="range.max"
                    [step]="range.step"
                    [formatter]="inUnit(range.unit)"
                    [value]="tried()[knob.variable] ?? knob.start"
                    (input)="try(knob, $any($event.target).value)"
                  />
                } @else {
                  <input
                    type="color"
                    class="form-control form-control-color"
                    [value]="tried()[knob.variable] ?? knob.start"
                    (input)="try(knob, $any($event.target).value)"
                  />
                }
              </label>
            }
            @if (css(); as css) {
              <app-code-block [code]="css" />
              <button
                type="button"
                class="btn-outline theme-secondary btn-sm"
                (click)="tried.set({})"
              >
                Reset
              </button>
            }
          </fieldset>
        }
        @if (part()) {
          @if (details.hasValue() && details.value(); as details) {
            <h3>Import it</h3>
            <app-code-block [code]="details.imports" />
            <h3>As it is on this page</h3>
            <app-code-block [code]="details.markup" />
            <app-api-tables [tables]="details.api" />
          } @else if (details.error()) {
            <p role="alert">This could not be loaded. Close it and try again.</p>
          } @else {
            <bs-skeleton lines="6" />
          }
        }
      </div>
      <div class="drawer-footer">
        <a class="btn-solid theme-primary" bsDrawerDismiss [routerLink]="'/' + page()?.id"
          >All examples of {{ page()?.title }}</a
        >
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      --bs-drawer-width: min(36rem, 100vw);
    }
    h3 {
      margin-block: 1.5rem 0.5rem;
      font-size: 1rem;
    }
    .try {
      display: grid;
      gap: 0.75rem;
      justify-items: start;
      margin-block-end: 1.5rem;
    }
    legend {
      font-size: 1rem;
      font-weight: 600;
    }
    .try label {
      display: grid;
      grid-template-columns: 11rem 10rem;
      align-items: center;
    }
    app-code-block {
      inline-size: 100%;
    }
    h3:first-child {
      margin-block-start: 0;
    }
  `,
})
export class PartDrawer {
  /** The page of the harbour, such as `harbour/manifest`. */
  readonly place = input.required<string>();
  /** The entry point that is shown. Empty when it is closed. */
  readonly part = model.required<string>();
  protected readonly page = linkedSignal<string, PageLink | undefined>({
    source: this.part,
    // The name stays until the drawer is gone.
    computation: (part, previous) => PAGES.find(({ id }) => id === part) ?? previous?.value,
  });

  protected readonly knobs = computed(() => KNOBS[this.part()]);
  /** What someone has set, by variable, until they look at another part or page. */
  protected readonly tried = linkedSignal<unknown, Record<string, string>>({
    source: () => [this.knobs(), this.place()],
    computation: () => ({}),
  });
  private readonly styles = computed(() =>
    (this.knobs()?.knobs ?? []).flatMap(({ variable, range }) => {
      const value = this.tried()[variable];
      return value === undefined ? [] : [[variable, value + (range?.unit ?? '')]];
    }),
  );
  /** To put into the styles of an app. */
  protected readonly css = computed(() => {
    const lines = this.styles().map(([variable, value]) => `  ${variable}: ${value};\n`);
    return lines.length ? `${this.knobs().selector} {\n${lines.join('')}}` : '';
  });

  constructor() {
    const document = inject(DOCUMENT);
    const marked = () =>
      document.querySelectorAll<HTMLElement>(`.section [data-part="${this.part()}"]`);
    afterRenderEffect(() => {
      if (!this.part()) return;
      // The drawer is beside it, so it has to be where it can be seen.
      marked()[0]?.scrollIntoView({ block: 'center' });
    });
    afterRenderEffect((onCleanup) => {
      const styles = this.styles();
      const elements = [...marked()];
      for (const { style } of elements) {
        for (const [variable, value] of styles) style.setProperty(variable, value);
      }
      onCleanup(() => {
        for (const { style } of elements) {
          for (const [variable] of styles) style.removeProperty(variable);
        }
      });
    });
  }

  protected inUnit(unit: string) {
    return (value: number) => `${value} ${unit}`;
  }

  protected try({ variable }: Knob, value: string): void {
    this.tried.update((tried) => ({ ...tried, [variable]: value }));
  }

  protected readonly details = resource({
    params: () => (this.part() ? { part: this.part(), place: this.place() } : undefined),
    loader: async ({ params: { part, place } }) => {
      const [{ SOURCES }, { api }] = await Promise.all([import('./sources'), this.page()!.load()]);
      const { html, code } = SOURCES[place];
      // What can be changed without code comes first.
      const isStyle = ({ title }: ApiTable) => title === 'CSS variables';
      return {
        imports: importOf(code, part),
        markup: markupOf(html, part),
        api: [...api.filter(isStyle), ...api.filter((table) => !isStyle(table))],
      };
    },
  });
}
