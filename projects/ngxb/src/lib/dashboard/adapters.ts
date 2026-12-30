import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { BsStorageService } from '@whiteink/ngxb/services';
import { catchError, Observable, of, throwError } from 'rxjs';
import type { BsDashboardLayout, BsDashboardPersistenceAdapter } from './model';

/** Keeps layouts in this browser, with `BsStorageService`. */
@Service()
export class BsLocalStorageDashboardAdapter implements BsDashboardPersistenceAdapter {
  private readonly storage = inject(BsStorageService);

  async load(dashboardId: string): Promise<BsDashboardLayout | null> {
    return this.storage.get<BsDashboardLayout>(`dashboard:${dashboardId}`);
  }

  async save(dashboardId: string, layout: BsDashboardLayout): Promise<void> {
    if (!this.storage.set(`dashboard:${dashboardId}`, layout))
      throw new Error('The browser keeps nothing more. Its storage may be full.');
  }

  async reset(dashboardId: string): Promise<void> {
    this.storage.remove(`dashboard:${dashboardId}`);
  }
}

export interface BsHttpDashboardOptions {
  /** `:id` in it becomes the id of the dashboard, such as `/api/dashboards/:id`. */
  loadUrl: string;
  /** Gets the layout as JSON, with `PUT`. Default: the `loadUrl`. */
  saveUrl?: string;
  headers?: Record<string, string>;
}

/** Keeps layouts on a server, with `HttpClient`. Make it where you can call `inject()`. */
export class BsHttpDashboardAdapter implements BsDashboardPersistenceAdapter {
  private readonly http = inject(HttpClient);

  constructor(private readonly options: BsHttpDashboardOptions) {}

  /** A 404 means that nothing was saved. */
  load(dashboardId: string): Observable<BsDashboardLayout | null> {
    const { loadUrl, headers } = this.options;
    return this.http
      .get<BsDashboardLayout | null>(addressOf(loadUrl, dashboardId), { headers })
      .pipe(
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && error.status === 404
            ? of(null)
            : throwError(() => error),
        ),
      );
  }

  save(dashboardId: string, layout: BsDashboardLayout): Observable<void> {
    const { loadUrl, saveUrl = loadUrl, headers } = this.options;
    // The last change is also sent when people leave the page at once.
    const options = { headers, keepalive: true };
    return this.http.put<void>(addressOf(saveUrl, dashboardId), layout, options);
  }
}

const addressOf = (url: string, id: string) => url.replace(':id', () => encodeURIComponent(id));
