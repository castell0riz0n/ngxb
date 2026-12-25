import { mergeApplicationConfig } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';
import { checkProviders } from './open';

/** Only for `npm run check:server`: takes over the pages that were drawn on the server. */
bootstrapApplication(App, mergeApplicationConfig({ providers: checkProviders }, appConfig)).catch(
  (error) => console.error(error),
);
