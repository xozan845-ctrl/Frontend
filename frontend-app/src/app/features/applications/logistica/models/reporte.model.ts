/** Resumen agregado de envíos de logística. */
export interface ResumenLogistica {
  totalShipments: number;
  enPreparacion: number;
  enviada: number;
  entregada: number;
  cancelada: number;
  montoTotal: number;
  montoEntregado: number;
}
