import type { Shipment } from './envio.model';
import type { FieldEmployee } from './personal.model';
import type { FieldIncident } from './incidencia.model';
import type { Ruta } from './ruta.model';
import type {
  ClientOfDay,
  Courier,
  DashboardKpi,
  DeliverySegment,
  MapRoute,
  MapVehicle,
  RouteOrder,
} from './logistica.model';

/** Datos de Core Engine que alimentan el tablero de logística. */
export interface DashboardSnapshot {
  shipments: readonly Shipment[];
  routes: readonly Ruta[];
  employees: readonly FieldEmployee[];
  incidents: readonly FieldIncident[];
}

/** Campos del tablero derivados del backend (sin UI ni estado de carga). */
export interface DashboardData {
  kpis: readonly DashboardKpi[];
  delivery: readonly DeliverySegment[];
  deliveryTotal: number;
  couriers: readonly Courier[];
  orders: readonly RouteOrder[];
  clients: readonly ClientOfDay[];
  routes: readonly MapRoute[];
  vehicles: readonly MapVehicle[];
}
