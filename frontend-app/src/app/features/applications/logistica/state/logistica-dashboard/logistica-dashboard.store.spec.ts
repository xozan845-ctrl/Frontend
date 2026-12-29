import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { CAPABILITY_MANIFEST_REPOSITORY } from '@domains/capabilities/public-api';
import { AuthStore } from '../../../auth/public-api';
import { ALL_ZONES } from '../../constants/logistica.constants';
import { ENVIO_REPOSITORY } from '../../repositories/envio.repository';
import { INCIDENCIA_REPOSITORY } from '../../repositories/incidencia.repository';
import { PERSONAL_REPOSITORY } from '../../repositories/personal.repository';
import { RUTA_REPOSITORY } from '../../repositories/ruta.repository';
import { LogisticaDashboardStore } from './logistica-dashboard.store';

const SHIPMENTS = [
  {
    id: 'e-1',
    guia: 'G-1',
    orderId: 'o-1',
    companyId: 'c-1',
    logisticsMode: 'propia' as const,
    providerType: null,
    providerTenantId: null,
    status: 'enviada',
    createdAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'e-2',
    guia: 'G-2',
    orderId: 'o-2',
    companyId: 'c-1',
    logisticsMode: 'propia' as const,
    providerType: null,
    providerTenantId: null,
    status: 'entregada',
    createdAt: '2026-12-10T00:00:00.000Z',
  },
];

const ROUTES = [
  {
    id: 'ruta-1',
    name: 'Ruta Centro',
    description: '',
    status: 'en_curso',
    assignedPersonalIds: ['personal-1'],
    assignedVehicleId: 'vehiculo-1',
    startDate: '',
    endDate: '',
    stops: [
      {
        id: 'parada-1',
        routeId: 'ruta-1',
        order: 1,
        name: 'Farmacia Central',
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
      {
        id: 'parada-2',
        routeId: 'ruta-1',
        order: 2,
        name: 'Bodega Norte',
        address: 'Carretera Norte',
        lat: null,
        lng: null,
        completed: true,
        type: 'logistica',
        phone: '',
        references: '',
        schedule: '',
        notes: '',
        createdAt: '',
        updatedAt: '',
      },
    ],
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'ruta-2',
    name: 'Ruta Norte',
    description: '',
    status: 'pendiente',
    assignedPersonalIds: ['personal-2'],
    assignedVehicleId: null,
    startDate: '',
    endDate: '',
    stops: [
      {
        id: 'parada-3',
        routeId: 'ruta-2',
        order: 1,
        name: 'Cliente Norte',
        address: 'Km 8',
        lat: 12.15,
        lng: -86.28,
        completed: false,
        type: 'cliente',
        phone: '7777',
        references: '',
        schedule: '10:00',
        notes: '',
        createdAt: '',
        updatedAt: '',
      },
    ],
    createdAt: '',
    updatedAt: '',
  },
];

const EMPLOYEES = [
  {
    id: 'personal-1',
    name: 'Ana',
    lastName: 'Pérez',
    cargo: 'conductor',
    status: 'en_ruta',
    phone: '',
    email: '',
    assignedRouteId: 'ruta-1',
    assignedVehicleId: 'vehiculo-1',
    checkIn: null,
    checkOut: null,
    lat: 12.13,
    lng: -86.25,
    locationTimestamp: null,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'personal-2',
    name: 'Luis',
    lastName: 'Méndez',
    cargo: 'conductor',
    status: 'activo',
    phone: '',
    email: '',
    assignedRouteId: 'ruta-2',
    assignedVehicleId: null,
    checkIn: null,
    checkOut: null,
    lat: null,
    lng: null,
    locationTimestamp: null,
    createdAt: '',
    updatedAt: '',
  },
];

const INCIDENTS = [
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
];

describe('LogisticaDashboardStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const envioRepo = {
    listAdmin: vi.fn(() => of(SHIPMENTS)),
    listCompany: vi.fn(() => of(SHIPMENTS)),
    assignProvider: vi.fn(),
    advanceStatus: vi.fn(),
  };
  const rutaRepo = { list: vi.fn(() => of(ROUTES)) };
  const personalRepo = { list: vi.fn(() => of(EMPLOYEES)) };
  const incidenciaRepo = { list: vi.fn(() => of(INCIDENTS)), update: vi.fn() };
  const auth = { user: vi.fn(() => ({ role: 'admin' })) };

  const setup = (): InstanceType<typeof LogisticaDashboardStore> => {
    TestBed.configureTestingModule({
      providers: [
        LogisticaDashboardStore,
        { provide: ENVIO_REPOSITORY, useValue: envioRepo },
        { provide: RUTA_REPOSITORY, useValue: rutaRepo },
        { provide: PERSONAL_REPOSITORY, useValue: personalRepo },
        { provide: INCIDENCIA_REPOSITORY, useValue: incidenciaRepo },
        { provide: AuthStore, useValue: auth },
        { provide: NotificationService, useValue: notification },
        { provide: CAPABILITY_MANIFEST_REPOSITORY, useValue: { get: () => of(null) } },
      ],
    });
    return TestBed.inject(LogisticaDashboardStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar el tablero desde Core Engine y derivar los KPIs', () => {
    const store = setup();

    store.load();

    expect(store.loading()).toBe(false);
    expect(store.kpis()).toHaveLength(4);
    expect(store.orders()).toHaveLength(2);
    expect(store.clients()).toHaveLength(3);
    expect(store.routes()).toHaveLength(2);
    expect(store.vehicles()).toHaveLength(1);
    expect(store.deliveryTotal()).toBe(3);
  });

  it('debe filtrar pedidos y clientes por la zona elegida (R-ST-3)', () => {
    const store = setup();
    store.load();

    store.setZoneFilter('Centro');

    expect(store.filteredOrders()).toHaveLength(1);
    expect(store.filteredOrders().every((order) => order.zone === 'Centro')).toBe(true);
    expect(store.filteredClients()).toHaveLength(2);
    expect(store.hasZoneFilter()).toBe(true);

    store.setZoneFilter(ALL_ZONES);

    expect(store.filteredOrders()).toHaveLength(2);
    expect(store.hasZoneFilter()).toBe(false);
  });

  it('debe derivar los repartidores activos del día', () => {
    const store = setup();
    store.load();

    expect(store.activeCouriers()).toBe(1);
    expect(store.couriers()[0]).toMatchObject({ name: 'Ana Pérez', routeLabel: 'Ruta Centro' });
  });

  it('debe usar las guías de la empresa cuando el rol no es admin', () => {
    auth.user.mockReturnValue({ role: 'empresario' } as never);
    const store = setup();
    store.load();

    expect(envioRepo.listCompany).toHaveBeenCalled();
    expect(envioRepo.listAdmin).not.toHaveBeenCalled();
  });

  it('debe cambiar la jornada sin alterar los datos cargados', () => {
    const store = setup();
    store.load();

    store.setDateLabel('Mañana, 20 de octubre de 2026');

    expect(store.dateLabel()).toBe('Mañana, 20 de octubre de 2026');
    expect(store.orders()).toHaveLength(2);
  });

  it('debe notificar cuando falla la carga del tablero', () => {
    rutaRepo.list.mockReturnValueOnce(throwError(() => new Error('sin rutas')));
    const store = setup();

    store.load();

    expect(store.loading()).toBe(false);
    expect(store.error()).toBe('sin rutas');
    expect(notification.showError).toHaveBeenCalledWith('sin rutas');
  });

  it('debe conservar los datos disponibles cuando una sección falla', () => {
    rutaRepo.list.mockReturnValueOnce(throwError(() => new Error('sin rutas')));
    const store = setup();

    store.load();

    expect(store.error()).toBe('sin rutas');
    expect(store.kpis()).toHaveLength(4);
    expect(store.routes()).toEqual([]);
    expect(store.couriers()).toHaveLength(2);
  });

  it('debe conservar rutas y pedidos cuando falla la carga del personal', () => {
    personalRepo.list.mockReturnValueOnce(throwError(() => new Error('sin personal')));
    const store = setup();

    store.load();

    expect(store.error()).toBe('sin personal');
    expect(store.routes()).toHaveLength(2);
    expect(store.orders()).toHaveLength(2);
    expect(store.couriers()).toEqual([]);
  });
});
