import { Routes } from '@angular/router';
import { SECTIONS as HARBOUR } from './harbour/sections';
import { entryOf, PAGES } from './pages';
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
  ...PAGES.map((page) => ({
    path: page.id,
    title: `${page.title} · NGXB`,
    loadComponent: () => import('./shared/component-page').then((module) => module.ComponentPage),
    data: { heading: page.title, entry: entryOf(page) },
    resolve: { page: page.load },
  })),
  { path: '**', redirectTo: '' },
];
