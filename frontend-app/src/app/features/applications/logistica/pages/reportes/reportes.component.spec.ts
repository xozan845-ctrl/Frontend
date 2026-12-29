import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import ReportesComponent from './reportes.component';
import { ReportesStore } from '../../state/reportes/reportes.store';
import { SeoService } from '@core/services/seo/seo.service';
import type { ResumenLogistica } from '../../models/reporte.model';

const resumen: ResumenLogistica = {
  totalShipments: 10,
  enPreparacion: 2,
  enviada: 3,
  entregada: 4,
  cancelada: 1,
  montoTotal: 1000,
  montoEntregado: 400,
};

describe('ReportesComponent', () => {
  const resumenSignal = signal<ResumenLogistica | null>(null);
  const loading = signal(false);
  const error = signal<string | null>(null);
  const store = {
    resumen: resumenSignal.asReadonly(),
    loading: loading.asReadonly(),
    error: error.asReadonly(),
    total: computed(() => resumenSignal()?.totalShipments ?? 0),
    deliveredPercent: computed(() => 40),
    statusBreakdown: computed(() =>
      resumenSignal()
        ? [
            {
              status: 'en_preparacion',
              label: 'En preparación',
              count: 2,
              percent: 20,
              tone: 'amber',
            },
            { status: 'enviada', label: 'Enviadas', count: 3, percent: 30, tone: 'blue' },
            { status: 'entregada', label: 'Entregadas', count: 4, percent: 40, tone: 'green' },
            { status: 'cancelada', label: 'Canceladas', count: 1, percent: 10, tone: 'red' },
          ]
        : [],
    ),
    load: vi.fn(),
  };
  const seo = { setPage: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [ReportesComponent],
      providers: [
        { provide: ReportesStore, useValue: store },
        { provide: SeoService, useValue: seo },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ReportesComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    resumenSignal.set(null);
    loading.set(false);
    error.set(null);
    TestBed.resetTestingModule();
  });

  it('debe cargar el reporte y mostrar tarjetas y desglose', async () => {
    resumenSignal.set(resumen);
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    expect(store.load).toHaveBeenCalled();
    expect(host.querySelector('[data-testid="reportes-total"]')?.textContent).toContain('10');
    expect(host.querySelector('[data-testid="reportes-delivered"]')?.textContent).toContain('4');
    expect(host.querySelectorAll('[data-testid^="reporte-estado-"]')).toHaveLength(4);
  });

  it('debe mostrar estados de carga, vacío y error', async () => {
    loading.set(true);
    const fixture = await setup();
    expect(fixture.nativeElement.querySelector('[role="status"]')).not.toBeNull();
    loading.set(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="reportes-empty"]')).not.toBeNull();
    error.set('No se pudo cargar el reporte.');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="reportes-error"]')).not.toBeNull();
  });
});
