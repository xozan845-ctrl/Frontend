import { TestBed } from '@angular/core/testing';
import { cashToday, type CashMovement } from '@domains/finance/public-api';
import { CashExportModalComponent } from './cash-export-modal.component';

function movement(): CashMovement {
  const date = cashToday();
  return {
    id: 'cash-1',
    date,
    createdAt: `${date}T12:00:00Z`,
    type: 'ingreso',
    concept: 'Venta',
    amount: 100,
    currency: 'NIO',
    originalAmount: 100,
    exchangeRate: 1,
    paymentMethod: 'efectivo',
    category: 'venta',
    source: 'venta',
    status: 'completado',
    reference: 'V-1',
    observations: '',
  };
}

const ORIGINAL_TZ = process.env['TZ'];
const ZONES = ['UTC', 'America/Managua', 'America/New_York', 'Europe/Madrid'] as const;
const INSTANTS = [
  '2026-12-31T23:59:59Z',
  '2027-01-01T00:00:00Z',
  '2027-01-01T00:11:54Z',
  '2027-01-01T06:00:00Z',
  '2027-01-15T12:00:00Z',
  '2027-02-01T00:00:00Z',
] as const;

function restoreTimezone(): void {
  if (ORIGINAL_TZ === undefined) {
    delete process.env['TZ'];
  } else {
    process.env['TZ'] = ORIGINAL_TZ;
  }
}

describe('CashExportModalComponent', () => {
  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CashExportModalComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(CashExportModalComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('movements', [movement()]);
    fixture.componentRef.setInput('methods', []);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  afterEach(() => {
    vi.useRealTimers();
    restoreTimezone();
    TestBed.resetTestingModule();
  });

  // regression: cash-export-local-date — el fixture debe usar la misma fecha local que el filtro.
  it('debe resumir el reporte y habilitar la exportación cuando la fecha local difiere de la UTC', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-01T00:11:54Z'));
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(fixture.componentInstance.report().count).toBe(1);
    expect(host.querySelector('[data-testid="cash-export-dialog"]')).not.toBeNull();
    expect(host.textContent).toContain('1 movimientos');
    expect(
      (host.querySelector('[data-testid="cash-export-excel"]') as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  describe.each(ZONES)('zona horaria %s', (zone) => {
    it.each(INSTANTS)(
      'debe incluir el movimiento del día local cuando el reloj marca %s',
      async (instant) => {
        process.env['TZ'] = zone;
        vi.useFakeTimers();
        vi.setSystemTime(new Date(instant));
        const fixture = await setup();

        expect(fixture.componentInstance.report().count).toBe(1);
      },
    );
  });
});
