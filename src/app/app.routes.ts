import { Routes } from '@angular/router';
import { APP_INFO } from './core/app-info';

const title = (page: string) => `${page} · ${APP_INFO.title}`;

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/dashboard').then((m) => m.Dashboard), title: title('Dashboard') },
  { path: 'orders', loadComponent: () => import('./pages/orders').then((m) => m.Orders), title: title('Orders') },
  { path: 'customers/new', loadComponent: () => import('./pages/customer-form').then((m) => m.CustomerForm), title: title('New customer') },
  { path: '**', loadComponent: () => import('./pages/not-found').then((m) => m.NotFound), title: title('Not found') },
];
