import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { GfkAvatar } from '@gic-forge-kit/ngx/avatar';
import { GfkBadge } from '@gic-forge-kit/ngx/badge';
import { GFK_LAYOUT } from '@gic-forge-kit/ngx/layout';
import { APP_INFO } from './core/app-info';
import { RuntimeConfigService } from './core/runtime-config';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, GFK_LAYOUT, GfkAvatar, GfkBadge],
  template: `
    <gfk-shell>
      <gfk-app-bar>
        <a gfkAppBarBrand routerLink="/">{{ info.title }}</a>
        @if (config().envName !== 'PROD') {
          <gfk-badge intent="warning">{{ config().envName }}</gfk-badge>
        }
        <gfk-theme-toggle />
        <gfk-avatar name="Ada Lovelace" size="sm" />
      </gfk-app-bar>

      <gfk-nav-rail label="Main">
        <a gfkNavRailItem icon="dashboard" label="Dashboard" routerLink="/" routerLinkActive="is-active" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: true }"></a>
        <a gfkNavRailItem icon="receipt_long" label="Orders" routerLink="/orders" routerLinkActive="is-active" ariaCurrentWhenActive="page"></a>
        <a gfkNavRailItem icon="person_add" label="New customer" routerLink="/customers/new" routerLinkActive="is-active" ariaCurrentWhenActive="page"></a>
        <a gfkNavRailItem gfkNavRailFooter icon="help" label="Help" href="https://github.com" target="_blank" rel="noopener"></a>
      </gfk-nav-rail>

      <router-outlet />
    </gfk-shell>
  `,
})
export class App {
  protected readonly info = APP_INFO;
  protected readonly config = inject(RuntimeConfigService).config;
}
