/** `ResumenLogisticaResponseDto` de `GET /logistica/reportes`. */
export interface BackendResumenLogisticaDTO {
  total_envios?: number | string | null;
  en_preparacion?: number | string | null;
  enviada?: number | string | null;
  entregada?: number | string | null;
  cancelada?: number | string | null;
  monto_total?: string | number | null;
  monto_entregado?: string | number | null;
}
