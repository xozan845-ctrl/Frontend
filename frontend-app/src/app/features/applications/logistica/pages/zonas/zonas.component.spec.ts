import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import ZonasComponent from './zonas.component';
import { ZonasStore } from '../../state/zonas/zonas.store';
import { SeoService } from '@core/services/seo/seo.service';
import type { Zona } from '../../models/zona.model';

const zonaActiva: Zona = {
  id: 'zona-1',
  companyId: 'empresa-demo',
  businessId: null,
  nombre: 'Centro histórico',
  codigo: 'centro-1',
  color: '#2563eb',
  activo: true,
  createdAt: '2026-10-21T10:00:00.000Z',
  updatedAt: '2026-10-22T10:00:00.000Z',
};
const zonaInactiva: Zona = {
  ...zonaActiva,
  id: 'zona-2',
  nombre: 'Zona Norte',
  codigo: 'norte',
  color: null,
  activo: false,
};

describe('ZonasComponent', () => {
  const zonas = signal<Zona[]>([]);
  const loading = signal(false);
  const saving = signal(false);
  const error = signal<string | null>(null);
  const actionError = signal<string | null>(null);
  const query = signal('');
  const statusFilter = signal<'all' | 'activa' | 'inactiva'>('all');
  const selectedZonaId = signal<string | null>(null);
  const store = {
    zonas: zonas.asReadonly(),
    loading: loading.asReadonly(),
    saving: saving.asReadonly(),
    error: error.asReadonly(),
    actionError: actionError.asReadonly(),
    query: query.asReadonly(),
    statusFilter: statusFilter.asReadonly(),
    selectedZonaId: selectedZonaId.asReadonly(),
    filteredZonas: computed(() => zonas()),
    selectedZona: computed(() => zonas().find((zona) => zona.id === selectedZonaId()) ?? null),
    totalZonas: computed(() => zonas().length),
    activeCount: computed(() => zonas().filter((zona) => zona.activo).length),
    inactiveCount: computed(() => zonas().filter((zona) => !zona.activo).length),
    load: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    selectZona: vi.fn((id: string | null) => selectedZonaId.set(id)),
    setQuery: vi.fn((value: string) => query.set(value)),
    setStatusFilter: vi.fn((value: 'all' | 'activa' | 'inactiva') => statusFilter.set(value)),
    clearActionError: vi.fn(() => actionError.set(null)),
  };
  const seo = { setPage: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [ZonasComponent],
      providers: [
        { provide: ZonasStore, useValue: store },
        { provide: SeoService, useValue: seo },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ZonasComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    zonas.set([zonaActiva, zonaInactiva]);
    loading.set(false);
    saving.set(false);
    error.set(null);
    actionError.set(null);
    query.set('');
    statusFilter.set('all');
    selectedZonaId.set('zona-1');
    TestBed.resetTestingModule();
  });

  it('debe cargar zonas y mostrar lista, contadores y detalle', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    expect(store.load).toHaveBeenCalled();
    expect(host.querySelectorAll('[data-testid="zona-row"]')).toHaveLength(2);
    expect(host.querySelector('[data-testid="zonas-total"]')?.textContent).toContain('2');
    expect(host.querySelector('[data-testid="zonas-active"]')?.textContent).toContain('1');
    expect(host.querySelector('[data-testid="zona-detail-title"]')?.textContent).toContain(
      'Centro histórico',
    );
  });

  it('debe crear una zona válida y validar el formulario', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const component = fixture.componentInstance;

    component.createForm.patchValue({ nombre: 'X', codigo: 'CON MAYÚSCULAS' });
    component.onCreate();
    expect(store.create).not.toHaveBeenCalled();

    const nombre = host.querySelector('[data-testid="zona-create-nombre"]') as HTMLInputElement;
    const codigo = host.querySelector('[data-testid="zona-create-codigo"]') as HTMLInputElement;
    const color = host.querySelector('[data-testid="zona-create-color"]') as HTMLInputElement;
    nombre.value = 'Zona Sur';
    nombre.dispatchEvent(new Event('input'));
    codigo.value = 'sur_2';
    codigo.dispatchEvent(new Event('input'));
    color.value = '#fff';
    color.dispatchEvent(new Event('input'));
    component.onCreate();
    expect(store.create).toHaveBeenCalledWith({
      nombre: 'Zona Sur',
      codigo: 'sur_2',
      color: '#fff',
    });
  });

  it('debe actualizar, alternar y eliminar zonas', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const component = fixture.componentInstance;
    component.editForm.patchValue({
      nombre: 'Centro',
      codigo: 'centro',
      color: '',
      activo: false,
    });
    component.onSaveSelected();
    expect(store.update).toHaveBeenCalledWith({
      id: 'zona-1',
      cambios: { nombre: 'Centro', codigo: 'centro', color: null, activo: false },
    });

    component.onToggleActive(zonaInactiva);
    expect(store.update).toHaveBeenCalledWith({ id: 'zona-2', cambios: { activo: true } });

    component.onDeleteSelected();
    expect(store.remove).toHaveBeenCalledWith('zona-1');
    expect(host.querySelector('[data-testid="zona-delete"]')).not.toBeNull();
  });

  it('debe filtrar y mostrar estados de carga, vacío y error', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const component = fixture.componentInstance;

    const search = host.querySelector('[data-testid="zonas-search"]') as HTMLInputElement;
    search.value = 'norte';
    search.dispatchEvent(new Event('input'));
    expect(store.setQuery).toHaveBeenCalledWith('norte');

    const select = host.querySelector('[data-testid="zonas-status-filter"]') as HTMLSelectElement;
    select.value = 'inactiva';
    select.dispatchEvent(new Event('change'));
    expect(store.setStatusFilter).toHaveBeenCalledWith('inactiva');

    component.selectZona(zonaInactiva);
    expect(store.selectZona).toHaveBeenCalledWith('zona-2');

    zonas.set([]);
    loading.set(true);
    fixture.detectChanges();
    expect(host.querySelector('[role="status"]')).not.toBeNull();
    loading.set(false);
    fixture.detectChanges();
    expect(host.querySelector('[data-testid="zonas-empty"]')).not.toBeNull();

    error.set('No se pudieron cargar las zonas.');
    actionError.set('Código duplicado.');
    fixture.detectChanges();
    expect(host.querySelector('[data-testid="zonas-error"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="zonas-action-error"]')).not.toBeNull();
  });

  it('debe tolerar acciones sin selección y filtros vacíos', async () => {
    selectedZonaId.set(null);
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const component = fixture.componentInstance;
    component.onSaveSelected();
    component.onDeleteSelected();
    expect(store.update).not.toHaveBeenCalled();
    expect(store.remove).not.toHaveBeenCalled();
    expect(host.querySelector('[data-testid="zona-detail"]')).toBeNull();

    const select = host.querySelector('[data-testid="zonas-status-filter"]') as HTMLSelectElement;
    select.value = '';
    select.dispatchEvent(new Event('change'));
    expect(store.setStatusFilter).toHaveBeenCalledWith('all');
    component.onToggleActive(zonaActiva);
    expect(store.update).toHaveBeenCalledWith({ id: 'zona-1', cambios: { activo: false } });
  });
});
