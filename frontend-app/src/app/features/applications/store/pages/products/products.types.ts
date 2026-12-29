/** Fila del ejemplo visual de reparto de una venta. */
export interface RepartoEjemploFila {
  etiqueta: string;
  detalle: string;
  monto: number;
  destacada?: boolean;
}

/** Segmento de la barra visual de distribución de una venta. */
export interface SegmentoReparto {
  etiqueta: string;
  porcentaje: number;
  color: string;
}
