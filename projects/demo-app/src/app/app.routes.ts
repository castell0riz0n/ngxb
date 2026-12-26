import { Routes } from '@angular/router';
import { SECTIONS as HARBOUR } from './harbour/sections';
import { PAGES, WITHOUT_ENTRY } from './pages';
import { SECTIONS } from './school/sections';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'NGXB, Angular components for Bootstrap 6',
    loadComponent: () => import('./home/home').then((module) => module.Home),
  },
  {
    path: 'theme-studio',
    title: 'Theme studio · NGXB',
    loadComponent: () => import('./theme-studio/theme-studio').then((module) => module.ThemeStudio),
  },
  {
    path: 'school',
    loadComponent: () => import('./school/frame').then((module) => module.Frame),
    children: SECTIONS.map(({ id, title, load }) => ({
      path: id.replace(/^school\/?/, ''),
      pathMatch: 'full' as const,
      title: `${title}, school demo · NGXB`,
      loadComponent: load,
    })),
  },
  {
    path: 'harbour',
    loadComponent: () => import('./harbour/frame').then((module) => module.HarbourFrame),
    children: HARBOUR.map(({ id, title, load }) => ({
      path: id.replace(/^harbour\/?/, ''),
      pathMatch: 'full' as const,
      title: `${title}, harbour demo · NGXB`,
      loadComponent: load,
      data: { place: id },
    })),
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
