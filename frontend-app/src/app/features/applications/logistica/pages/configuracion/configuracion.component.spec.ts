import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import ConfiguracionComponent from './configuracion.component';
import { ConfiguracionStore } from '../../state/configuracion/configuracion.store';
import { SeoService } from '@core/services/seo/seo.service';
import type { ConfiguracionLogistica } from '../../models/configuracion.model';

const configuracion: ConfiguracionLogistica = {
  companyId: 'empresa-demo',
  nombreOperacion: 'Operación Centro',
  telefonoContacto: '+505 8888 0000',
  correoContacto: 'ops@empresa.test',
  horaCorte: '17:00',
  permitirContraentrega: false,
  notificarIncidencias: true,
  configurada: true,
  updatedAt: '2026-10-22T10:00:00.000Z',
};

describe('ConfiguracionComponent', () => {
  const configSignal = signal<ConfiguracionLogistica | null>(null);
  const loading = signal(false);
  const saving = signal(false);
  const error = signal<string | null>(null);
  const actionError = signal<string | null>(null);
  const store = {
    configuracion: configSignal.asReadonly(),
    loading: loading.asReadonly(),
    saving: saving.asReadonly(),
    error: error.asReadonly(),
    actionError: actionError.asReadonly(),
    isConfigured: computed(() => configSignal()?.configurada === true),
    operationName: computed(() => configSignal()?.nombreOperacion ?? '—'),
    contactSummary: computed(() => {
      const data = configSignal();
      if (!data) return '—';
      return (
        [data.telefonoContacto, data.correoContacto].filter(Boolean).join(' · ') || 'Sin contacto'
      );
    }),
    cutoffLabel: computed(() => configSignal()?.horaCorte || 'Sin hora de corte'),
    enabledOptionsCount: computed(() => {
      const data = configSignal();
      if (!data) return 0;
      return Number(data.permitirContraentrega) + Number(data.notificarIncidencias);
    }),
    load: vi.fn(),
    save: vi.fn(),
    clearActionError: vi.fn(() => actionError.set(null)),
  };
  const seo = { setPage: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [ConfiguracionComponent],
      providers: [
        { provide: ConfiguracionStore, useValue: store },
        { provide: SeoService, useValue: seo },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ConfiguracionComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    configSignal.set(configuracion);
    loading.set(false);
    saving.set(false);
    error.set(null);
    actionError.set(null);
    TestBed.resetTestingModule();
  });

  it('debe cargar, sincronizar el formulario y mostrar resumen', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    expect(store.load).toHaveBeenCalled();
    expect(host.querySelector('[data-testid="configuracion-status"]')?.textContent).toContain(
      'Configurada',
    );
    expect(
      host.querySelector('[data-testid="configuracion-nombre-resumen"]')?.textContent,
    ).toContain('Operación Centro');
    expect(fixture.componentInstance.form.getRawValue()).toMatchObject({
      nombreOperacion: 'Operación Centro',
      telefonoContacto: '+505 8888 0000',
      correoContacto: 'ops@empresa.test',
      horaCorte: '17:00',
      permitirContraentrega: false,
      notificarIncidencias: true,
    });
  });

  it('debe validar y guardar la configuración', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;

    component.form.patchValue({ nombreOperacion: 'X', correoContacto: 'no-es-correo' });
    component.onSave();
    expect(store.save).not.toHaveBeenCalled();

    component.form.patchValue({
      nombreOperacion: 'Operación Norte',
      telefonoContacto: '',
      correoContacto: 'ops@norte.test',
      horaCorte: '18:30',
      permitirContraentrega: true,
      notificarIncidencias: false,
    });
    component.onSave();
    expect(store.save).toHaveBeenCalledWith({
      nombreOperacion: 'Operación Norte',
      telefonoContacto: '',
      correoContacto: 'ops@norte.test',
      horaCorte: '18:30',
      permitirContraentrega: true,
      notificarIncidencias: false,
    });
  });

  it('debe mostrar carga, error y error de acción', async () => {
    configSignal.set(null);
    loading.set(true);
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[role="status"]')).not.toBeNull();
    loading.set(false);
    error.set('No se pudo cargar la configuración.');
    actionError.set('Configuración inválida.');
    fixture.detectChanges();
    expect(host.querySelector('[data-testid="configuracion-error"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="configuracion-action-error"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="configuracion-status"]')?.textContent).toContain(
      'Sin configurar',
    );
  });
});
