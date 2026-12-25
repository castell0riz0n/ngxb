import { Routes } from '@angular/router';
import { PAGES } from './pages';

export const routes: Routes = [
  ...PAGES.map(({ id, title, load }) => ({
    path: id,
    title: `${title} · NGXB`,
    loadComponent: () => import('./shared/component-page').then((module) => module.ComponentPage),
    data: { heading: title },
    resolve: { page: load },
  })),
  { path: '**', redirectTo: PAGES[0].id },
];
