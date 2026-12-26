import { Routes } from '@angular/router';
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
  ...PAGES.map(({ id, title, load }) => ({
    path: id,
    title: `${title} · NGXB`,
    loadComponent: () => import('./shared/component-page').then((module) => module.ComponentPage),
    data: { heading: title, entry: WITHOUT_ENTRY.includes(id) ? '' : id },
    resolve: { page: load },
  })),
  { path: '**', redirectTo: '' },
];
