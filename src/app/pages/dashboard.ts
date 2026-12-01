import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GfkIcon } from '@gic-forge-kit/ngx';
import { GfkBadge } from '@gic-forge-kit/ngx/badge';
import { GfkButton } from '@gic-forge-kit/ngx/button';
import { GFK_CARD } from '@gic-forge-kit/ngx/card';
import { GfkPageHeader } from '@gic-forge-kit/ngx/layout';
import { GfkProgress } from '@gic-forge-kit/ngx/progress';
import { formatCurrency, formatNumber } from '@gic-forge-kit/js-utils/format';
import { APP_INFO } from '../core/app-info';
import { RuntimeConfigService } from '../core/runtime-config';
import { ORDERS } from '../data/orders.data';

@Component({
  selector: 'app-dashboard',
  imports: [GFK_CARD, GfkBadge, GfkButton, GfkIcon, GfkPageHeader, GfkProgress, RouterLink],
  template: `
    <gfk-page-header [title]="info.title" [subtitle]="info.description">
      <a gfkButton routerLink="/orders"><gfk-icon name="receipt_long" />View orders</a>
    </gfk-page-header>

    <div class="gfk-grid gfk-grid-auto gfk-gap-4 gfk-mb-6">
      @for (k of kpis(); track k.label) {
        <gfk-card>
          <gfk-card-body>
            <div class="gfk-flex gfk-items-center gfk-justify-between">
              <span class="gfk-text-muted gfk-text-sm">{{ k.label }}</span>
              <gfk-icon [name]="k.icon" class="gfk-text-muted" />
            </div>
            <div class="gfk-text-3xl gfk-font-semibold gfk-mt-2 gfk-tabular-nums">{{ k.value }}</div>
            <gfk-badge [intent]="k.trend >= 0 ? 'success' : 'danger'" class="gfk-mt-2">{{ k.trend >= 0 ? '+' : '' }}{{ k.trend }}% vs last month</gfk-badge>
          </gfk-card-body>
        </gfk-card>
      }
    </div>

    <div class="gfk-grid gfk-gap-4" style="grid-template-columns: repeat(auto-fit, minmax(320px, 1fr))">
      <gfk-card>
        <gfk-card-header title="Fulfilment" subtitle="This week" />
        <gfk-card-body class="gfk-flex gfk-flex-col gfk-gap-4">
          @for (p of progress; track p.label) {
            <div>
              <div class="gfk-flex gfk-justify-between gfk-text-sm gfk-mb-1"><span>{{ p.label }}</span><span class="gfk-text-muted">{{ p.value }}%</span></div>
              <gfk-progress [value]="p.value" [intent]="p.intent" [label]="p.label" />
            </div>
          }
        </gfk-card-body>
      </gfk-card>
      <gfk-card>
        <gfk-card-header title="Environment" subtitle="From /config.json (runtime config)" />
        <gfk-card-body>
          <dl class="gfk-data-card__fields">
            <dt>Environment</dt><dd>{{ config().envName }}</dd>
            <dt>Version</dt><dd>{{ config().version }}</dd>
            <dt>API base URL</dt><dd><code>{{ config().apiBaseUrl }}</code></dd>
          </dl>
        </gfk-card-body>
      </gfk-card>
    </div>
  `,
})
export class Dashboard {
  protected readonly info = APP_INFO;
  protected readonly config = inject(RuntimeConfigService).config;
  protected readonly kpis = computed(() => {
    const revenue = ORDERS.filter((o) => o.status !== 'Cancelled' && o.status !== 'Refunded').reduce((s, o) => s + o.total, 0);
    return [
      { label: 'Revenue', value: formatCurrency(revenue, 'SGD', { maximumFractionDigits: 0 }), icon: 'payments', trend: 12.4 },
      { label: 'Orders', value: formatNumber(ORDERS.length), icon: 'receipt_long', trend: 4.1 },
      { label: 'Pending', value: formatNumber(ORDERS.filter((o) => o.status === 'Pending').length), icon: 'schedule', trend: -2.3 },
      { label: 'Customers', value: formatNumber(new Set(ORDERS.map((o) => o.customer)).size), icon: 'group', trend: 8 },
    ];
  });
  protected readonly progress = [
    { label: 'Picked', value: 82, intent: 'primary' as const },
    { label: 'Packed', value: 64, intent: 'info' as const },
    { label: 'Shipped', value: 41, intent: 'success' as const },
  ];
}
