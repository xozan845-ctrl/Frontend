import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import MapaClientesComponent from './mapa-clientes.component';
import { ClientesStore } from '../../state/clientes/clientes.store';
import { SeoService } from '@core/services/seo/seo.service';
import { LEAFLET_API, LeafletApi } from '../../services/leaflet-api/leaflet-api.port';
import type { ClienteLogistico } from '../../models/cliente.model';

const cliente: ClienteLogistico = {
  id: 'cliente-1',
  name: 'Farmacia Central',
  type: 'mayorista',
  email: '',
  phone: '8888',
  address: 'Calle 1',
  lat: 12.13,
  lng: -86.25,
  createdAt: '2026-10-21T10:00:00.000Z',
};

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

describe('MapaClientesComponent', () => {
  const clientes = signal<ClienteLogistico[]>([]);
  const loading = signal(false);
  const error = signal<string | null>(null);
  const query = signal('');
  const selectedClienteId = signal<string | null>(null);
  const store = {
    clientes: clientes.asReadonly(),
    loading: loading.asReadonly(),
    error: error.asReadonly(),
    query: query.asReadonly(),
    selectedClienteId: selectedClienteId.asReadonly(),
    filteredClientes: computed(() => clientes()),
    selectedCliente: computed(() => clientes().find((c) => c.id === selectedClienteId()) ?? null),
    totalClientes: computed(() => clientes().length),
    geolocatedCount: computed(() => clientes().filter((c) => c.lat !== null).length),
    mapMarkers: computed(() =>
      clientes()
        .filter((c) => c.lat !== null)
        .map((c) => ({
          id: c.id,
          label: c.name,
          tone: 'blue' as const,
          lat: c.lat as number,
          lng: c.lng as number,
        })),
    ),
    load: vi.fn(),
    setQuery: vi.fn((value: string) => query.set(value)),
    selectCliente: vi.fn((id: string | null) => selectedClienteId.set(id)),
  };
  const seo = { setPage: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [MapaClientesComponent],
      providers: [
        { provide: ClientesStore, useValue: store },
        { provide: SeoService, useValue: seo },
        { provide: LEAFLET_API, useValue: createLeafletMock() as unknown as LeafletApi },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(MapaClientesComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    clientes.set([]);
    loading.set(false);
    error.set(null);
    query.set('');
    selectedClienteId.set(null);
    TestBed.resetTestingModule();
  });

  it('debe cargar los clientes y mostrar lista y mapa', async () => {
    clientes.set([cliente]);
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    expect(store.load).toHaveBeenCalled();
    expect(host.querySelectorAll('[data-testid="cliente-row"]')).toHaveLength(1);
    expect(host.querySelector('[data-testid="map-panel"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="clientes-total"]')?.textContent).toContain('1');
  });

  it('debe buscar y seleccionar un cliente', async () => {
    clientes.set([cliente]);
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const search = host.querySelector('[data-testid="clientes-search"]') as HTMLInputElement;
    search.value = 'farmacia';
    search.dispatchEvent(new Event('input'));
    expect(store.setQuery).toHaveBeenCalledWith('farmacia');
    (host.querySelector('[data-testid="cliente-select-cliente-1"]') as HTMLButtonElement).click();
    expect(store.selectCliente).toHaveBeenCalledWith('cliente-1');
  });

  it('debe mostrar carga, vacío y error', async () => {
    loading.set(true);
    const fixture = await setup();
    expect(fixture.nativeElement.querySelector('[role="status"]')).not.toBeNull();
    loading.set(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="clientes-empty"]')).not.toBeNull();
    error.set('No se pudieron cargar los clientes.');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="clientes-error"]')).not.toBeNull();
  });
});
