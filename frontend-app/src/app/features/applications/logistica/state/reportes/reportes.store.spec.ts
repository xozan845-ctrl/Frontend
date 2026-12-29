import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ReportesStore } from './reportes.store';
import { REPORTE_REPOSITORY, ReporteRepository } from '../../repositories/reporte.repository';
import { NotificationService } from '@core/services/notification/notification.service';
import { ResumenLogistica } from '../../models/reporte.model';

const resumen: ResumenLogistica = {
  totalShipments: 10,
  enPreparacion: 2,
  enviada: 3,
  entregada: 4,
  cancelada: 1,
  montoTotal: 1000,
  montoEntregado: 400,
};

describe('ReportesStore', () => {
  let repo: ReporteRepository;
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const setup = () => {
    repo = { resumen: vi.fn(() => of<ResumenLogistica>(resumen)) };
    TestBed.configureTestingModule({
      providers: [
        ReportesStore,
        { provide: REPORTE_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(ReportesStore);
  };
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe cargar el resumen y derivar porcentajes y desglose', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.resumen()).toEqual(resumen));
    expect(store.total()).toBe(10);
    expect(store.deliveredPercent()).toBe(40);
    expect(store.statusBreakdown().map((item) => item.count)).toEqual([2, 3, 4, 1]);
    expect(store.statusBreakdown()[2]).toMatchObject({ status: 'entregada', percent: 40 });
  });

  it('debe registrar el error de carga', async () => {
    const store = setup();
    vi.mocked(repo.resumen).mockReturnValue(throwError(() => new Error('sin permiso')));
    store.load();
    await vi.waitFor(() => expect(store.error()).toBe('sin permiso'));
    expect(notification.showError).toHaveBeenCalledWith('sin permiso');
  });

  it('debe limpiar y reiniciar', async () => {
    const store = setup();
    store.load();
    await vi.waitFor(() => expect(store.resumen()).toEqual(resumen));
    store.clearError();
    expect(store.error()).toBeNull();
    store.reset();
    expect(store.resumen()).toBeNull();
  });
});
