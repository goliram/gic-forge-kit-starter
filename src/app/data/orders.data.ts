export type OrderStatus = 'Paid' | 'Pending' | 'Shipped' | 'Cancelled' | 'Refunded';
export interface Order {
  id: string;
  customer: string;
  email: string;
  country: string;
  status: OrderStatus;
  total: number;
  items: number;
  placed: Date;
}
const first = ['Ada', 'Grace', 'Alan', 'Katherine', 'Linus', 'Margaret', 'Tim', 'Barbara', 'Dennis', 'Radia', 'Ken', 'Frances'];
const last = ['Lovelace', 'Hopper', 'Turing', 'Johnson', 'Torvalds', 'Hamilton', 'Berners-Lee', 'Liskov', 'Ritchie', 'Perlman', 'Thompson', 'Allen'];
const countries = ['Singapore', 'United Kingdom', 'United States', 'India', 'Japan', 'Germany', 'Australia'];
const statuses: OrderStatus[] = ['Paid', 'Pending', 'Shipped', 'Cancelled', 'Refunded'];

export const ORDERS: Order[] = Array.from({ length: 137 }, (_, i) => {
  const f = first[(i * 7) % first.length]!;
  const l = last[(i * 5) % last.length]!;
  return {
    id: `ORD-${10240 + i}`,
    customer: `${f} ${l}`,
    email: `${f}.${l}`.toLowerCase().replace(/[^a-z.]/g, '') + '@example.com',
    country: countries[(i * 3) % countries.length]!,
    status: statuses[((i * 11) % 7) % statuses.length]!,
    total: Math.round(((i * 7919) % 5000) * 1.37 + 20),
    items: ((i * 13) % 9) + 1,
    placed: new Date(2026, 10, 30 - (i % 60), 9 + (i % 9), (i * 17) % 60),
  };
});

export const statusIntent = (s: unknown) =>
  (({ Paid: 'success', Shipped: 'info', Pending: 'warning', Cancelled: 'neutral', Refunded: 'danger' }) as const)[s as OrderStatus] ?? 'neutral';
