import { Injectable, inject, signal } from '@angular/core';
import { RuntimeConfigService } from '../core/runtime-config';
import { ORDERS, Order } from './orders.data';

/**
 * Example data service. Replace the body of `load()` with a real call, e.g.
 *   const res = await fetch(`${this.config.config().apiBaseUrl}/orders`);
 * The API base URL comes from the runtime config (APP_API_BASE_URL in ecosystem.config.cjs).
 */
@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly config = inject(RuntimeConfigService);
  readonly orders = signal<Order[]>([]);
  readonly loading = signal(false);

  async load(): Promise<void> {
    this.loading.set(true);
    await new Promise((r) => setTimeout(r, 400)); // simulated latency
    this.orders.set(ORDERS);
    this.loading.set(false);
  }

  update(id: string, patch: Partial<Order>): void {
    this.orders.update((list) => list.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  }

  get apiBaseUrl(): string {
    return this.config.config().apiBaseUrl;
  }
}
