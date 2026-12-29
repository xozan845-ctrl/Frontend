import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import IncidenciasComponent from './incidencias.component';
import { IncidenciasStore } from '../../state/incidencias/incidencias.store';
import { SeoService } from '@core/services/seo/seo.service';
import type { FieldIncident } from '../../models/incidencia.model';

const incident: FieldIncident = {
  id: 'incidencia-1',
  type: 'mecanica',
  status: 'abierta',
  description: 'Llanta pinchada.',
  personalId: 'personal-1',
  vehicleId: 'vehiculo-1',
  routeId: 'ruta-1',
  resolution: '',
  createdAt: '2026-10-23T09:00:00.000Z',
  updatedAt: '2026-10-23T09:00:00.000Z',
};

const resolved: FieldIncident = {
  ...incident,
  id: 'incidencia-2',
  type: 'clima',
  status: 'resuelta',
  description: 'Lluvia fuerte.',
  resolution: 'Reprogramada',
};

describe('IncidenciasComponent', () => {
  const incidents = signal<FieldIncident[]>([]);
  const loading = signal(false);
  const error = signal<string | null>(null);
  const selectedIncidentId = signal<string | null>(null);
  const statusFilter = signal<string | null>(null);
  const savingId = signal<string | null>(null);
  const creating = signal(false);
  const filteredIncidents = computed(() =>
    statusFilter() ? incidents().filter((item) => item.status === statusFilter()) : incidents(),
  );
  const selectedIncident = computed(
    () => incidents().find((item) => item.id === selectedIncidentId()) ?? null,
  );
  const store = {
    incidents: incidents.asReadonly(),
    loading: loading.asReadonly(),
    error: error.asReadonly(),
    selectedIncidentId: selectedIncidentId.asReadonly(),
    statusFilter: statusFilter.asReadonly(),
    savingId: savingId.asReadonly(),
    creating: creating.asReadonly(),
    filteredIncidents,
    selectedIncident,
    totalIncidents: computed(() => incidents().length),
    openCount: computed(() => incidents().filter((item) => item.status === 'abierta').length),
    inProgressCount: computed(
      () => incidents().filter((item) => item.status === 'en_progreso').length,
    ),
    resolvedCount: computed(() => incidents().filter((item) => item.status === 'resuelta').length),
    load: vi.fn(),
    selectIncident: vi.fn((id: string | null) => selectedIncidentId.set(id)),
    setStatusFilter: vi.fn((value: string | null) => statusFilter.set(value)),
    createIncident: vi.fn(),
    updateIncident: vi.fn(),
  };
  const seo = { setPage: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [IncidenciasComponent],
      providers: [
        { provide: IncidenciasStore, useValue: store },
        { provide: SeoService, useValue: seo },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(IncidenciasComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    incidents.set([]);
    loading.set(false);
    error.set(null);
    selectedIncidentId.set(null);
    statusFilter.set(null);
    savingId.set(null);
    creating.set(false);
    TestBed.resetTestingModule();
  });

  it('debe cargar incidencias al entrar', async () => {
    await setup();

    expect(store.load).toHaveBeenCalled();
  });

  it('debe reportar una incidencia desde el formulario', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    (host.querySelector('[data-testid="incidencias-new"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    const type = host.querySelector('[data-testid="incidencia-new-type"]') as HTMLSelectElement;
    type.value = 'clima';
    type.dispatchEvent(new Event('change'));
    const desc = host.querySelector(
      '[data-testid="incidencia-new-description"]',
    ) as HTMLTextAreaElement;
    desc.value = 'Lluvia fuerte';
    desc.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    (host.querySelector('[data-testid="incidencia-create-submit"]') as HTMLButtonElement).click();

    expect(store.createIncident).toHaveBeenCalledWith({
      type: 'clima',
      description: 'Lluvia fuerte',
    });
  });

  it('debe listar y mostrar el detalle', async () => {
    incidents.set([incident, resolved]);
    selectedIncidentId.set('incidencia-1');
    const fixture = await setup();

    expect(fixture.nativeElement.querySelectorAll('[data-testid="incidencia-row"]')).toHaveLength(
      2,
    );
    expect(fixture.nativeElement.querySelector('[data-testid="incidencia-detail"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Llanta pinchada.');
  });

  it('debe filtrar y seleccionar una incidencia', async () => {
    incidents.set([incident, resolved]);
    selectedIncidentId.set('incidencia-1');
    const fixture = await setup();

    const filter = fixture.nativeElement.querySelector(
      '[data-testid="incidencias-status-filter"]',
    ) as HTMLSelectElement;
    filter.value = 'resuelta';
    filter.dispatchEvent(new Event('change'));
    expect(store.setStatusFilter).toHaveBeenCalledWith('resuelta');

    fixture.nativeElement
      .querySelector('[data-testid="incidencia-select-incidencia-2"]')
      .dispatchEvent(new Event('click'));
    expect(store.selectIncident).toHaveBeenCalledWith('incidencia-2');
  });

  it('debe guardar estado y resolución', async () => {
    incidents.set([incident]);
    selectedIncidentId.set('incidencia-1');
    const fixture = await setup();

    const status = fixture.nativeElement.querySelector(
      '[data-testid="incidencia-target-status"]',
    ) as HTMLSelectElement;
    status.value = 'en_progreso';
    status.dispatchEvent(new Event('change'));

    const resolution = fixture.nativeElement.querySelector(
      '[data-testid="incidencia-resolution"]',
    ) as HTMLTextAreaElement;
    resolution.value = 'En taller';
    resolution.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    fixture.nativeElement
      .querySelector('[data-testid="incidencia-save"]')
      .dispatchEvent(new Event('click'));

    expect(store.updateIncident).toHaveBeenCalledWith({
      id: 'incidencia-1',
      status: 'en_progreso',
      resolution: 'En taller',
      personalId: 'personal-1',
      vehicleId: 'vehiculo-1',
      routeId: 'ruta-1',
    });
  });

  it('debe mostrar carga, vacío y error', async () => {
    loading.set(true);
    const fixture = await setup();
    expect(fixture.nativeElement.querySelector('[role="status"]')).not.toBeNull();

    loading.set(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="incidencias-empty"]')).not.toBeNull();

    error.set('No se pudieron cargar las incidencias.');
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[data-testid="incidencias-error"]').textContent,
    ).toContain('No se pudieron cargar las incidencias.');
  });

  it('debe enviar referencias al reportar y actualizarlas', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    (host.querySelector('[data-testid="incidencias-new"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    const desc = host.querySelector(
      '[data-testid="incidencia-new-description"]',
    ) as HTMLTextAreaElement;
    desc.value = 'Retraso por tráfico';
    desc.dispatchEvent(new Event('input'));
    const personal = host.querySelector(
      '[data-testid="incidencia-new-personal"]',
    ) as HTMLInputElement;
    personal.value = 'personal-2';
    personal.dispatchEvent(new Event('input'));
    const vehicle = host.querySelector(
      '[data-testid="incidencia-new-vehicle"]',
    ) as HTMLInputElement;
    vehicle.value = 'vehiculo-2';
    vehicle.dispatchEvent(new Event('input'));
    const route = host.querySelector('[data-testid="incidencia-new-route"]') as HTMLInputElement;
    route.value = 'ruta-2';
    route.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    (host.querySelector('[data-testid="incidencia-create-submit"]') as HTMLButtonElement).click();
    expect(store.createIncident).toHaveBeenCalledWith({
      type: 'mecanica',
      description: 'Retraso por tráfico',
      personalId: 'personal-2',
      vehicleId: 'vehiculo-2',
      routeId: 'ruta-2',
    });

    incidents.set([incident]);
    selectedIncidentId.set('incidencia-1');
    fixture.detectChanges();
    const editPersonal = host.querySelector(
      '[data-testid="incidencia-personal"]',
    ) as HTMLInputElement;
    expect(editPersonal.value).toBe('personal-1');
    editPersonal.value = 'personal-9';
    editPersonal.dispatchEvent(new Event('input'));
    const editVehicle = host.querySelector(
      '[data-testid="incidencia-vehicle"]',
    ) as HTMLInputElement;
    editVehicle.value = '';
    editVehicle.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    (host.querySelector('[data-testid="incidencia-save"]') as HTMLButtonElement).click();
    expect(store.updateIncident).toHaveBeenCalledWith({
      id: 'incidencia-1',
      status: 'abierta',
      resolution: undefined,
      personalId: 'personal-9',
      vehicleId: '',
      routeId: 'ruta-1',
    });
  });
});
