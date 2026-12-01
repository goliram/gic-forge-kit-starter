import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideGfk, provideGfkIcons, withMaterialSymbols } from '@gic-forge-kit/ngx';
import { routes } from './app.routes';
import { provideRuntimeConfig } from './core/runtime-config';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideRuntimeConfig(),
    provideGfk({ theme: 'light' }),
    // Icons are served from assets/gfk-icons/material (copied from @material-symbols/svg-400 in angular.json).
    provideGfkIcons(withMaterialSymbols({ baseUrl: 'assets/gfk-icons/material' })),
  ],
};
