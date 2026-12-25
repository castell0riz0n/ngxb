import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'datepicker',
    title: 'Datepicker · NGXB',
    loadComponent: () =>
      import('./pages/datepicker/datepicker-page').then((module) => module.DatepickerPage),
  },
  { path: '**', redirectTo: 'datepicker' },
];
