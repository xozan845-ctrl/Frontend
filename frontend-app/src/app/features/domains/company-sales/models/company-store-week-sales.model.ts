/** Venta de un día dentro de la semana de una tienda. */
export interface StoreWeekDay {
  label: string;
  dayStart: number;
  amount: number;
}

/** Ventas de una tienda en los últimos 7 días y su total. */
export interface StoreWeekSales {
  /** Importe de las ventas válidas del periodo. */
  total: number;
  /** Cantidad de ventas válidas del periodo. */
  count: number;
  /** Cantidad de pedidos registrados en la tienda durante el mismo periodo. */
  orders: number;
  /** Ticket promedio por venta válida; 0 cuando no hay ventas. */
  averageTicket: number;
  days: readonly StoreWeekDay[];
}
