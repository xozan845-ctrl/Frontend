import { adaptDashboardSnapshot, resolveZone } from './logistica-dashboard.adapter';
import type { Ruta } from '../../models/ruta.model';

function route(overrides: Partial<Ruta> = {}): Ruta {
  return {
    id: 'ruta-1',
    name: 'Ruta Centro',
    description: '',
    status: 'en_curso',
    assignedPersonalIds: [],
    assignedVehicleId: null,
    startDate: '',
    endDate: '',
    stops: [
      {
        id: 'parada-1',
        routeId: 'ruta-1',
        order: 1,
        name: 'Farmacia',
        address: 'Calle 1',
        lat: 12.13,
        lng: -86.25,
        completed: false,
        type: 'cliente',
        phone: '8888',
        references: '',
        schedule: '8:00',
        notes: '',
        createdAt: '',
        updatedAt: '',
      },
    ],
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

describe('logistica-dashboard.adapter', () => {
  it('debe devolver un tablero vacío sin datos', () => {
    const data = adaptDashboardSnapshot({
      shipments: [],
      routes: [],
      employees: [],
      incidents: [],
    });

    expect(data.deliveryTotal).toBe(0);
    expect(data.kpis.map((kpi) => kpi.value)).toEqual(['0', '0', '0', '0']);
    expect(data.orders).toEqual([]);
    expect(data.routes).toEqual([]);
  });

  it('debe derivar KPIs, entregas y tablas desde Core Engine', () => {
    const data = adaptDashboardSnapshot({
      shipments: [
        {
          id: 'e-1',
          guia: 'G-1',
          orderId: 'o-1',
          companyId: 'c-1',
          logisticsMode: 'propia',
          providerType: null,
          providerTenantId: null,
          status: 'enviada',
          createdAt: '',
        },
        {
          id: 'e-2',
          guia: 'G-2',
          orderId: 'o-2',
          companyId: 'c-1',
          logisticsMode: 'propia',
          providerType: null,
          providerTenantId: null,
          status: 'entregada',
          createdAt: '',
        },
      ],
      routes: [
        route(),
        route({
          id: 'ruta-2',
          name: 'Ruta Norte',
          status: 'pendiente',
          stops: [
            {
              ...route().stops[0],
              id: 'parada-2',
              routeId: 'ruta-2',
              name: 'Bodega',
              completed: true,
            },
          ],
        }),
      ],
      employees: [
        {
          id: 'p-1',
          name: 'Ana',
          lastName: 'Pérez',
          cargo: 'conductor',
          status: 'en_ruta',
          phone: '',
          email: '',
          assignedRouteId: 'ruta-1',
          assignedVehicleId: 'v-1',
          checkIn: null,
          checkOut: null,
          lat: 12.13,
          lng: -86.25,
          locationTimestamp: null,
          createdAt: '',
          updatedAt: '',
        },
      ],
      incidents: [
        {
          id: 'i-1',
          type: 'mecanica',
          status: 'abierta',
          description: '',
          personalId: null,
          vehicleId: null,
          routeId: 'ruta-1',
          resolution: '',
          createdAt: '',
          updatedAt: '',
        },
      ],
    });

    expect(data.deliveryTotal).toBe(2);
    expect(data.kpis.find((kpi) => kpi.id === 'visits')?.value).toBe('1');
    expect(data.kpis.find((kpi) => kpi.id === 'transit')?.value).toBe('1');
    expect(data.kpis.find((kpi) => kpi.id === 'delivered')?.value).toBe('1');
    expect(data.delivery.find((segment) => segment.status === 'incidencia')?.count).toBe(1);
    expect(data.couriers[0]).toMatchObject({ delivered: 0, total: 1, zone: 'Centro' });
    expect(data.orders[0]).toMatchObject({ client: 'Farmacia', zone: 'Centro', status: 'en_ruta' });
    expect(data.clients).toHaveLength(2);
    expect(data.routes[0]).toMatchObject({ label: 'Ruta Centro' });
    expect(data.vehicles).toHaveLength(1);
  });

  it('debe degradar con datos incompletos sin romper el tablero', () => {
    const data = adaptDashboardSnapshot({
      shipments: [],
      routes: [
        route({
          stops: [
            {
              ...route().stops[0],
              name: '',
              address: '',
              phone: '',
              schedule: '',
              lat: null,
              lng: null,
            },
          ],
        }),
        route({ id: 'ruta-vacia', name: 'Ruta vacía', stops: [] }),
      ],
      employees: [
        {
          id: 'p-2',
          name: 'Luis',
          lastName: '',
          cargo: 'conductor',
          status: 'activo',
          phone: '',
          email: '',
          assignedRouteId: null,
          assignedVehicleId: null,
          checkIn: null,
          checkOut: null,
          lat: 12.1,
          lng: -86.2,
          locationTimestamp: null,
          createdAt: '',
          updatedAt: '',
        },
      ],
      incidents: [],
    });

    expect(data.kpis.find((kpi) => kpi.id === 'visits')?.value).toBe('1');
    expect(data.couriers[0]).toMatchObject({ routeLabel: 'Sin ruta', zone: 'Sin zona', total: 0 });
    expect(data.orders[0]).toMatchObject({ client: 'Cliente', eta: 'Sin horario' });
    expect(data.clients[0]).toMatchObject({ address: 'Sin dirección', phone: '—' });
    expect(data.routes).toEqual([]);
    expect(data.vehicles[0]).toMatchObject({ id: 'p-2' });
  });

  it('debe resolver la zona por el nombre de la ruta', () => {
    expect(resolveZone('Ruta Centro')).toBe('Centro');
    expect(resolveZone('Ruta norte')).toBe('Norte');
    expect(resolveZone('Bodega central')).toBe('Bodega central');
  });
});
