import { Component, input, linkedSignal, model, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BsDrawer, BsDrawerDismiss } from '@whiteink/ngxb/drawer';
import { BsSkeleton } from '@whiteink/ngxb/skeleton';
import { PageLink, PAGES } from '../../pages';
import { ApiTable, ApiTables } from '../../shared/api-tables';
import { CodeBlock } from '../../shared/code-block';
import { importOf, markupOf } from './snippet';

/** What a part of the page is: its import, its markup on this page, and what can be changed. */
@Component({
  selector: 'app-part-drawer',
  imports: [ApiTables, BsDrawer, BsDrawerDismiss, BsSkeleton, CodeBlock, RouterLink],
  template: `
    <dialog
      bsDrawer
      placement="end"
      aria-labelledby="part-title"
      [open]="!!part()"
      (openChange)="$event || part.set('')"
    >
      <div class="drawer-header">
        <h2 class="drawer-title" id="part-title">{{ page()?.title }}</h2>
        <button type="button" class="btn-close" aria-label="Close" bsDrawerDismiss></button>
      </div>
      <div class="drawer-body">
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
      --bs-drawer-width: min(46rem, 100vw);
    }
    h3 {
      margin-block: 1.5rem 0.5rem;
      font-size: 1rem;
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
