import type { OrderResponse } from '../../../orders/public-api';
import type { StoreWeekDay, StoreWeekSales } from '../../models/company-store-week-sales.model';

const WEEK_LENGTH = 7;
const WEEKDAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const NON_SALE_STATUSES = new Set(['cancelada', 'cancelled', 'devuelta', 'returned']);

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Ventas de una tienda en los últimos 7 días (hoy incluido), agrupadas por día local. */
export function buildStoreWeekSales(
  orders: readonly OrderResponse[],
  storeId: string,
  now: Date = new Date(),
): StoreWeekSales {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days: StoreWeekDay[] = Array.from({ length: WEEK_LENGTH }, (_, index) => {
    const day = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - (WEEK_LENGTH - 1 - index),
    );
    return { label: WEEKDAY_LABELS[day.getDay()], dayStart: startOfDay(day), amount: 0 };
  });

  let count = 0;
  for (const order of orders) {
    if (order.storeId !== storeId || NON_SALE_STATUSES.has(order.status.toLowerCase())) continue;
    const createdAt = new Date(order.createdAt);
    if (Number.isNaN(createdAt.getTime())) continue;
    const dayStart = startOfDay(createdAt);
    const day = days.find((candidate) => candidate.dayStart === dayStart);
    if (!day) continue;
    day.amount += order.total;
    count += 1;
  }

  const total = days.reduce((sum, day) => sum + day.amount, 0);
  return { total: Math.round(total * 100) / 100, count, days };
}
