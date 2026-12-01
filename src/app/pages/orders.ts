import { Component, OnInit, inject } from '@angular/core';
import { GfkIcon } from '@gic-forge-kit/ngx';
import { GfkButton } from '@gic-forge-kit/ngx/button';
import { GFK_DATA_TABLE, GfkColumn } from '@gic-forge-kit/ngx/data-table';
import { GfkDialogService } from '@gic-forge-kit/ngx/dialog';
import { GfkPageHeader } from '@gic-forge-kit/ngx/layout';
import { GFK_MENU } from '@gic-forge-kit/ngx/menu';
import { GfkToastService } from '@gic-forge-kit/ngx/toast';
import { Order, statusIntent } from '../data/orders.data';
import { OrdersService } from '../data/orders.service';

@Component({
  selector: 'app-orders',
  imports: [GFK_DATA_TABLE, GFK_MENU, GfkButton, GfkIcon, GfkPageHeader],
  template: `
    <gfk-page-header title="Orders" subtitle="Search, sort, filter, select and export">
      <button gfkButton><gfk-icon name="add" />New order</button>
    </gfk-page-header>

    <gfk-data-table
      title="All orders"
      [data]="service.orders()"
      [columns]="columns"
      [loading]="service.loading()"
      filterable
      exportable
      refreshable
      rowClickable
      selectable="multiple"
      stateKey="orders"
      exportFileName="orders"
      [(selection)]="selected"
      (refresh)="service.load()"
      (rowClick)="toast.info('Open ' + $event.id)"
    >
      <button gfkButton gfkBulkActions size="sm" variant="outline" intent="danger" (click)="cancelSelected()">Cancel orders</button>

      <ng-template gfkCell="customer" [gfkCellOf]="service.orders()" let-row>
        <div class="gfk-font-medium">{{ row.customer }}</div>
        <div class="gfk-text-muted gfk-text-xs">{{ row.email }}</div>
      </ng-template>

      <ng-template gfkRowActions [gfkRowActionsOf]="service.orders()" let-row>
        <button gfkButton variant="ghost" intent="neutral" size="sm" iconOnly [attr.aria-label]="'Actions for ' + row.id" [gfkMenuTriggerFor]="menu">
          <gfk-icon name="more_vert" size="sm" />
        </button>
        <ng-template #menu>
          <div gfkMenu>
            <button gfkMenuItem (triggered)="toast.info('Open ' + row.id)"><gfk-icon name="visibility" />View</button>
            <button gfkMenuItem (triggered)="toast.success('Invoice sent for ' + row.id)"><gfk-icon name="mail" />Send invoice</button>
            <div gfkMenuSeparator></div>
            <button gfkMenuItem intent="danger" (triggered)="cancel(row)"><gfk-icon name="cancel" />Cancel order</button>
          </div>
        </ng-template>
      </ng-template>
    </gfk-data-table>
  `,
})
export class Orders implements OnInit {
  protected readonly service = inject(OrdersService);
  protected readonly toast = inject(GfkToastService);
  private readonly dialog = inject(GfkDialogService);
  protected selected: Order[] = [];

  protected readonly columns: GfkColumn<Order>[] = [
    { key: 'id', header: 'Order', sticky: true, mobile: 'subtitle', width: '120px' },
    { key: 'customer', header: 'Customer', mobile: 'title', minWidth: '200px' },
    { key: 'country', header: 'Country', filter: 'select' },
    { key: 'status', header: 'Status', filter: 'select', badge: statusIntent },
    { key: 'items', header: 'Items', type: 'number', align: 'end', filter: 'none', hidden: true },
    { key: 'total', header: 'Total', type: 'currency', currency: 'SGD', align: 'end', filter: 'none' },
    { key: 'placed', header: 'Placed', type: 'datetime', filter: 'none' },
  ];

  ngOnInit(): void {
    if (!this.service.orders().length) void this.service.load();
  }

  protected async cancel(order: Order): Promise<void> {
    const ok = await this.dialog.confirm({ title: `Cancel ${order.id}?`, message: 'The customer will be notified and refunded.', confirmText: 'Cancel order', cancelText: 'Keep order', intent: 'danger' });
    if (!ok) return;
    this.service.update(order.id, { status: 'Cancelled' });
    this.toast.show({ message: `${order.id} cancelled`, intent: 'success', action: { label: 'Undo', run: () => this.service.update(order.id, { status: order.status }) } });
  }

  protected async cancelSelected(): Promise<void> {
    const n = this.selected.length;
    if (!(await this.dialog.confirm({ title: `Cancel ${n} orders?`, confirmText: `Cancel ${n} orders`, intent: 'danger' }))) return;
    for (const o of this.selected) this.service.update(o.id, { status: 'Cancelled' });
    this.selected = [];
    this.toast.success(`${n} orders cancelled`);
  }
}
