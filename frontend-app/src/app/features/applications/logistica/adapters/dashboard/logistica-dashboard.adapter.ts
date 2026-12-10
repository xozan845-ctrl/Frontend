import { personalFullName } from '../../models/personal.model';
import type { DashboardData, DashboardSnapshot } from '../../models/logistica-dashboard.model';
import { ROUTE_TONE_CLASSES } from '../../constants/logistica.constants';
import type {
  ClientOfDay,
  Courier,
  MapRoute,
  MapVehicle,
  RouteOrder,
  RouteTone,
} from '../../models/logistica.model';

const TONES: readonly RouteTone[] = ['blue', 'green', 'amber', 'red'];
const ZONE_NAMES = ['Centro', 'Norte', 'Este', 'Sur'] as const;

function toneFor(index: number): RouteTone {
  return TONES[index % TONES.length];
}

/** Reconoce la zona por el nombre de la ruta; si no, usa el nombre completo. */
export function resolveZone(name: string): string {
  const normalized = name.toLowerCase();
  return ZONE_NAMES.find((zone) => normalized.includes(zone.toLowerCase())) ?? name;
}

function percent(count: number, total: number): number {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

/** Convierte envíos, rutas, personal e incidencias en el VM del tablero. */
export function adaptDashboardSnapshot(snapshot: DashboardSnapshot): DashboardData {
  const { shipments, routes, employees, incidents } = snapshot;
  const stops = routes.flatMap((route, routeIndex) =>
    route.stops.map((stop) => ({ route, stop, routeIndex })),
  );
  const completed = stops.filter(({ stop }) => stop.completed);
  const pending = stops.filter(({ stop }) => !stop.completed);
  const activeRoutes = routes.filter((route) => route.status === 'en_curso');
  const inTransit = shipments.filter((shipment) => shipment.status === 'enviada').length;
  const openIncidents = incidents.filter((incident) => incident.status !== 'resuelta').length;
  const total = stops.length;
  const delivered = completed.length;
  const pendingInRoute = pending.filter(({ route }) => route.status === 'en_curso').length;
  const pendingOther = pending.length - pendingInRoute;

  const couriers: Courier[] = employees
    .filter((employee) => employee.cargo === 'conductor')
    .map((employee) => {
      const route = routes.find((candidate) => candidate.id === employee.assignedRouteId);
      const routeStops = route?.stops ?? [];
      return {
        id: employee.id,
        name: personalFullName(employee),
        initials: [employee.name, employee.lastName]
          .filter(Boolean)
          .map((part) => part.charAt(0).toUpperCase())
          .join(''),
        routeLabel: route?.name || 'Sin ruta',
        zone: route ? resolveZone(route.name) : 'Sin zona',
        delivered: routeStops.filter((stop) => stop.completed).length,
        total: routeStops.length,
        status: employee.status === 'en_ruta' ? 'en_ruta' : 'disponible',
      };
    });

  const orders: RouteOrder[] = pending.slice(0, 20).map(({ route, stop, routeIndex }) => ({
    id: stop.id,
    client: stop.name || 'Cliente',
    address: stop.address || 'Sin dirección',
    zone: resolveZone(route.name),
    routeLabel: route.name,
    tone: toneFor(routeIndex),
    status: route.status === 'en_curso' ? 'en_ruta' : 'pendiente',
    eta: stop.schedule || 'Sin horario',
  }));

  const clients: ClientOfDay[] = stops.slice(0, 20).map(({ route, stop, routeIndex }, index) => ({
    id: index + 1,
    name: stop.name || 'Cliente',
    zone: resolveZone(route.name),
    address: stop.address || 'Sin dirección',
    phone: stop.phone || '—',
    routeNumber: routeIndex + 1,
    tone: toneFor(routeIndex),
  }));

  const mapRoutes: MapRoute[] = routes
    .map((route, index) => {
      const tone = toneFor(index);
      return {
        id: route.id,
        label: route.name,
        tone,
        color: ROUTE_TONE_CLASSES[tone].hex,
        stops: route.stops
          .filter((stop) => stop.lat !== null && stop.lng !== null)
          .sort((left, right) => left.order - right.order)
          .map((stop) => ({ lat: stop.lat as number, lng: stop.lng as number, order: stop.order })),
      };
    })
    .filter((route) => route.stops.length > 0);

  const vehicles: MapVehicle[] = employees
    .filter((employee) => employee.lat !== null && employee.lng !== null)
    .map((employee, index) => ({
      id: employee.assignedVehicleId ?? employee.id,
      label: personalFullName(employee),
      tone: toneFor(index),
      lat: employee.lat as number,
      lng: employee.lng as number,
    }));

  return {
    kpis: [
      {
        id: 'visits',
        label: 'Clientes por visitar',
        value: String(pending.length),
        hint: `de ${total} programados`,
        icon: 'fa-solid fa-user-group',
        tone: 'blue',
        testId: 'kpi-visitas',
      },
      {
        id: 'routes',
        label: 'Rutas activas',
        value: String(activeRoutes.length),
        hint: `de ${routes.length} programadas`,
        icon: 'fa-solid fa-route',
        tone: 'green',
        testId: 'kpi-rutas',
      },
      {
        id: 'transit',
        label: 'Pedidos en tránsito',
        value: String(inTransit),
        hint: 'en ruta actualmente',
        icon: 'fa-solid fa-box',
        tone: 'amber',
        testId: 'kpi-transito',
      },
      {
        id: 'delivered',
        label: 'Entregas completadas',
        value: String(delivered),
        hint: `de ${total} programados (${percent(delivered, total)}%)`,
        icon: 'fa-solid fa-circle-check',
        tone: 'emerald',
        testId: 'kpi-entregas',
      },
    ],
    delivery: [
      {
        status: 'entregado',
        label: 'Entregados',
        count: delivered,
        percent: percent(delivered, total),
        tone: 'green',
      },
      {
        status: 'en_ruta',
        label: 'En ruta',
        count: pendingInRoute,
        percent: percent(pendingInRoute, total),
        tone: 'blue',
      },
      {
        status: 'pendiente',
        label: 'Pendientes',
        count: pendingOther,
        percent: percent(pendingOther, total),
        tone: 'amber',
      },
      {
        status: 'incidencia',
        label: 'Incidencias',
        count: openIncidents,
        percent: percent(openIncidents, total),
        tone: 'red',
      },
    ],
    deliveryTotal: total,
    couriers,
    orders,
    clients,
    routes: mapRoutes,
    vehicles,
  };
}
