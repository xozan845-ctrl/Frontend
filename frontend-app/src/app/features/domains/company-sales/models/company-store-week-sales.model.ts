/** Venta de un día dentro de la semana de una tienda. */
export interface StoreWeekDay {
  label: string;
  dayStart: number;
  amount: number;
}

/** Ventas de una tienda en los últimos 7 días y su total. */
export interface StoreWeekSales {
  total: number;
  count: number;
  days: readonly StoreWeekDay[];
}
