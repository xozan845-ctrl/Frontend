import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ConfiguracionStore } from './configuracion.store';
import {
  CONFIGURACION_REPOSITORY,
  ConfiguracionRepository,
} from '../../repositories/configuracion.repository';
import { NotificationService } from '@core/services/notification/notification.service';
import { ConfiguracionLogistica } from '../../models/configuracion.model';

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

describe('ConfiguracionStore', () => {
  let repo: ConfiguracionRepository;
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const setup = () => {
    repo = {
      obtener: vi.fn(() => of<ConfiguracionLogistica>(configuracion)),
      actualizar: vi.fn((cambio) =>
        of<ConfiguracionLogistica>({
          ...configuracion,
          nombreOperacion: cambio.nombreOperacion,
          permitirContraentrega: cambio.permitirContraentrega,
          notificarIncidencias: cambio.notificarIncidencias,
          updatedAt: '2026-10-23T10:00:00.000Z',
        }),
      ),
    };
    TestBed.configureTestingModule({
      providers: [
        ConfiguracionStore,
        { provide: CONFIGURACION_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(ConfiguracionStore);
  };
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar la configuración y derivar resumen', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.configuracion()).toEqual(configuracion));
    expect(store.isConfigured()).toBe(true);
    expect(store.operationName()).toBe('Operación Centro');
    expect(store.contactSummary()).toContain('ops@empresa.test');
    expect(store.cutoffLabel()).toBe('17:00');
    expect(store.enabledOptionsCount()).toBe(1);
  });

  it('debe derivar defaults cuando no está configurada', async () => {
    const store = setup();
    vi.mocked(repo.obtener).mockReturnValue(
      of({
        ...configuracion,
        configurada: false,
        telefonoContacto: null,
        correoContacto: null,
        horaCorte: null,
      }),
    );
    store.load();
    await vi.waitFor(() => expect(store.configuracion()).not.toBeNull());
    expect(store.isConfigured()).toBe(false);
    expect(store.contactSummary()).toBe('Sin contacto');
    expect(store.cutoffLabel()).toBe('Sin hora de corte');
  });

  it('debe guardar cambios y notificar éxito', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.configuracion()).not.toBeNull());
    store.save({
      nombreOperacion: 'Operación Norte',
      telefonoContacto: '',
      correoContacto: '',
      horaCorte: '18:30',
      permitirContraentrega: true,
      notificarIncidencias: false,
    });
    await vi.waitFor(() => expect(store.saving()).toBe(false));
    expect(store.configuracion()?.nombreOperacion).toBe('Operación Norte');
    expect(store.enabledOptionsCount()).toBe(1);
    expect(notification.showSuccess).toHaveBeenCalledWith('Configuración guardada.');
  });

  it('debe registrar errores de carga y guardado', async () => {
    const store = setup();
    vi.mocked(repo.obtener).mockReturnValue(throwError(() => new Error('sin config')));
    store.load();
    await vi.waitFor(() => expect(store.error()).toBe('sin config'));
    expect(notification.showError).toHaveBeenCalledWith('sin config');

    vi.mocked(repo.actualizar).mockReturnValue(throwError(() => new Error('inválida')));
    store.save({
      nombreOperacion: 'X',
      telefonoContacto: '',
      correoContacto: '',
      horaCorte: '',
      permitirContraentrega: false,
      notificarIncidencias: true,
    });
    await vi.waitFor(() => expect(store.actionError()).toBe('inválida'));
    expect(store.saving()).toBe(false);
    store.clearActionError();
    expect(store.actionError()).toBeNull();
  });
});
