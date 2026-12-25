import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideBsConfig } from '@whiteink/ngxb';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Menus, comboboxes and datepickers come up from the bottom of a phone.
    provideBsConfig({ mobileSheet: { enabled: true } }),
    provideRouter(routes, withComponentInputBinding()),
  ],
};
