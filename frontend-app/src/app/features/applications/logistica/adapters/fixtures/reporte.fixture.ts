/** `ResumenLogisticaResponseDto` de `GET /logistica/reportes`. */
export const RESUMEN_LOGISTICA_FIXTURE = {
  total_envios: 12,
  en_preparacion: 2,
  enviada: 3,
  entregada: 6,
  cancelada: 1,
  monto_total: '12500.50',
  monto_entregado: '6800.00',
} as const;
