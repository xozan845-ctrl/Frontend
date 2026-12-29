import { BackendResumenLogisticaDTO } from '../../models/reporte.dto';
import { ResumenLogistica } from '../../models/reporte.model';

function toInt(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : 0;
}

function toMoney(value: unknown): number {
  if (value === null || value === undefined || value === '') return 0;
  const parsed = typeof value === 'number' ? value : Number(String(value).replace(',', '.'));
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 100) / 100 : 0;
}

/** Normaliza el resumen de logística; `null` si no es un objeto. */
export function adaptResumenLogisticaFromBackend(raw: unknown): ResumenLogistica | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const data = raw as BackendResumenLogisticaDTO;
  return {
    totalShipments: toInt(data.total_envios),
    enPreparacion: toInt(data.en_preparacion),
    enviada: toInt(data.enviada),
    entregada: toInt(data.entregada),
    cancelada: toInt(data.cancelada),
    montoTotal: toMoney(data.monto_total),
    montoEntregado: toMoney(data.monto_entregado),
  };
}
