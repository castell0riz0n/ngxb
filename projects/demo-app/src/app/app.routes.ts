import { Routes } from '@angular/router';
import { PAGES, WITHOUT_ENTRY } from './pages';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'NGXB, Angular components for Bootstrap 6',
    loadComponent: () => import('./home/home').then((module) => module.Home),
  },
  ...PAGES.map(({ id, title, load }) => ({
    path: id,
    title: `${title} · NGXB`,
    loadComponent: () => import('./shared/component-page').then((module) => module.ComponentPage),
    data: { heading: title, entry: WITHOUT_ENTRY.includes(id) ? '' : id },
    resolve: { page: load },
  })),
  { path: '**', redirectTo: '' },
];
