import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { SeoService } from '@core/services/seo/seo.service';
import { NotificationService } from '@core/services/notification/notification.service';
import { CAPABILITY_MANIFEST_REPOSITORY } from '@domains/capabilities/public-api';
import { AuthStore } from '../../../auth/public-api';
import { ENVIO_REPOSITORY } from '../../repositories/envio.repository';
import { INCIDENCIA_REPOSITORY } from '../../repositories/incidencia.repository';
import { PERSONAL_REPOSITORY } from '../../repositories/personal.repository';
import { RUTA_REPOSITORY } from '../../repositories/ruta.repository';
import { LEAFLET_API, LeafletApi } from '../../services/leaflet-api/leaflet-api.port';
import { LogisticaDashboardStore } from '../../state/logistica-dashboard/logistica-dashboard.store';
import LogisticaDashboardComponent from './dashboard.component';

const STOP = {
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
};

const ROUTES = [
  {
    id: 'ruta-1',
    name: 'Ruta Centro',
    description: '',
    status: 'en_curso',
    assignedPersonalIds: [],
    assignedVehicleId: 'v-1',
    startDate: '',
    endDate: '',
    stops: [STOP, { ...STOP, id: 'parada-2', order: 2, name: 'Bodega', completed: true }],
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'ruta-2',
    name: 'Ruta Norte',
    description: '',
    status: 'pendiente',
    assignedPersonalIds: [],
    assignedVehicleId: null,
    startDate: '',
    endDate: '',
    stops: [{ ...STOP, id: 'parada-3', routeId: 'ruta-2', name: 'Cliente Norte' }],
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
    assignedVehicleId: 'v-1',
    checkIn: null,
    checkOut: null,
    lat: 12.13,
    lng: -86.25,
    locationTimestamp: null,
    createdAt: '',
    updatedAt: '',
  },
];

const SHIPMENTS = [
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
];

function createLeafletMock() {
  const markerInstance = { addTo: vi.fn(), bindTooltip: vi.fn() };
  markerInstance.addTo.mockReturnValue(markerInstance);
  markerInstance.bindTooltip.mockReturnValue(markerInstance);

  const layerGroupInstance = { addTo: vi.fn(), clearLayers: vi.fn() };
  layerGroupInstance.addTo.mockReturnValue(layerGroupInstance);

  const mapInstance = {
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    setView: vi.fn(),
    remove: vi.fn(),
  };

  return {
    map: vi.fn(() => mapInstance),
    tileLayer: vi.fn(() => ({ addTo: vi.fn() })),
    polyline: vi.fn(() => ({ addTo: vi.fn() })),
    marker: vi.fn(() => markerInstance),
    divIcon: vi.fn(() => ({})),
    layerGroup: vi.fn(() => layerGroupInstance),
    control: { attribution: vi.fn(() => ({ addTo: vi.fn() })) },
  };
}

describe('LogisticaDashboardComponent', () => {
  const seo = { setPage: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [LogisticaDashboardComponent],
      providers: [
        provideRouter([]),
        LogisticaDashboardStore,
        {
          provide: ENVIO_REPOSITORY,
          useValue: { listAdmin: () => of(SHIPMENTS), listCompany: () => of(SHIPMENTS) },
        },
        { provide: RUTA_REPOSITORY, useValue: { list: () => of(ROUTES) } },
        { provide: PERSONAL_REPOSITORY, useValue: { list: () => of(EMPLOYEES) } },
        { provide: INCIDENCIA_REPOSITORY, useValue: { list: () => of([]), update: vi.fn() } },
        { provide: AuthStore, useValue: { user: () => ({ role: 'admin' }) } },
        { provide: NotificationService, useValue: { showError: vi.fn(), showSuccess: vi.fn() } },
        { provide: CAPABILITY_MANIFEST_REPOSITORY, useValue: { get: () => of(null) } },
        { provide: LEAFLET_API, useValue: createLeafletMock() as unknown as LeafletApi },
        { provide: SeoService, useValue: seo },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LogisticaDashboardComponent);
    fixture.detectChanges();
    return fixture;
  };

  const loadDashboard = (fixture: Awaited<ReturnType<typeof setup>>) => {
    fixture.detectChanges();
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe navegar a rutas y repartidores desde las acciones del tablero', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');

    (host.querySelector('[data-testid="logistica-new-route"]') as HTMLButtonElement).click();
    (host.querySelector('[data-testid="logistica-assign-courier"]') as HTMLButtonElement).click();

    expect(navigate).toHaveBeenCalledTimes(2);
  });

  it('debe mostrar las cuatro tarjetas KPI con datos reales', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelectorAll('[data-testid^="kpi-"]')).toHaveLength(4);
    expect(host.querySelector('[data-testid="kpi-visitas"]')?.textContent).toContain('2');
    expect(host.querySelector('[data-testid="kpi-entregas"]')?.textContent).toContain('1');
    expect(host.querySelector('[data-testid="order-row"]')).not.toBeNull();
  });

  it('debe filtrar pedidos y clientes con el selector de zona', async () => {
    const fixture = await setup();
    loadDashboard(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const select = host.querySelector('[data-testid="logistica-zone-select"]') as HTMLSelectElement;

    select.value = 'Centro';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(host.querySelectorAll('[data-testid="order-row"]')).toHaveLength(1);
    expect(host.querySelectorAll('[data-testid="client-row"]')).toHaveLength(2);
  });

  it('debe cambiar la jornada con el selector de fecha', async () => {
    const fixture = await setup();
    loadDashboard(fixture);
    const host = fixture.nativeElement as HTMLElement;
    const select = host.querySelector('[data-testid="logistica-date-select"]') as HTMLSelectElement;

    select.value = 'Mañana, 20 de octubre de 2026';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(fixture.componentInstance.store.dateLabel()).toBe('Mañana, 20 de octubre de 2026');
  });

  it('debe aplicar el SEO del tablero y restaurarlo al salir (R-UX-6)', async () => {
    const fixture = await setup();

    expect(seo.setPage).toHaveBeenCalledWith(
      'Logística',
      expect.stringContaining('rutas y entregas'),
    );

    fixture.destroy();
    expect(seo.reset).toHaveBeenCalled();
  });
});
