import { mergeApplicationConfig } from '@angular/core';
import { bootstrapApplication, BootstrapContext } from '@angular/platform-browser';
import { provideServerRendering, RenderMode, withRoutes } from '@angular/ssr';
import { App } from './app/app';
import { appConfig } from './app/app.config';
import { checkProviders } from './open';

const config = mergeApplicationConfig({ providers: checkProviders }, appConfig, {
  providers: [
    provideServerRendering(withRoutes([{ path: '**', renderMode: RenderMode.Prerender }])),
  ],
});

/** Only for `npm run check:server`, which shows that the components can be drawn on a server. */
export default (context: BootstrapContext) => bootstrapApplication(App, config, context);
