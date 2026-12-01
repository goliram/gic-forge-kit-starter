import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GfkButton } from '@gic-forge-kit/ngx/button';
import { GfkEmptyState } from '@gic-forge-kit/ngx/empty-state';

@Component({
  selector: 'app-not-found',
  imports: [GfkEmptyState, GfkButton, RouterLink],
  template: `
    <gfk-empty-state title="Page not found" description="The page you are looking for does not exist or has moved." icon="travel_explore">
      <a gfkButton gfkEmptyActions routerLink="/">Go to dashboard</a>
    </gfk-empty-state>
  `,
})
export class NotFound {}
