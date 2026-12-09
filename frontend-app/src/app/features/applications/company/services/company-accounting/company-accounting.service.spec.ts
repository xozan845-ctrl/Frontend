import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CompanyAccountingService } from './company-accounting.service';
import { environment } from '../../../../../../environments/environment';

const BASE = 'https://api.test';
const ACCOUNT = {
  codigo: '1101',
  nombre: 'Caja',
  tipo: 'ACTIVO',
  naturaleza: 'DEUDORA',
  nivel: 3,
  estado: 'activa',
};
const JOURNAL = {
  id: 'j-1',
  fecha: '2026-12-09',
  concepto: 'Aporte',
  tipo: 'MANUAL',
  moneda: 'NIO',
  estado: 'registrado',
  creado_por: 'u-1',
  creado_en: '2026-12-09T12:00:00.000Z',
  debe_cents: 10000,
  haber_cents: 10000,
  detalles: [],
};

describe('CompanyAccountingService', () => {
  let service: CompanyAccountingService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CompanyAccountingService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => {
    environment.apiUrl = 'https://api.test';
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
    httpMock.verify();
  });

  it('debe listar/crear cuentas y asientos', () => {
    build();

    service.listAccounts().subscribe();
    httpMock.expectOne(`${BASE}/finanzas/cuentas`).flush([ACCOUNT]);

    service
      .createAccount({ code: '1101', name: 'Caja', type: 'ACTIVO', nature: 'DEUDORA' })
      .subscribe();
    const account = httpMock.expectOne(`${BASE}/finanzas/cuentas`);
    expect(account.request.method).toBe('POST');
    expect(account.request.body).toMatchObject({ codigo: '1101' });
    account.flush(ACCOUNT);

    service.listJournals().subscribe();
    httpMock.expectOne(`${BASE}/finanzas/asientos`).flush([JOURNAL]);

    service
      .createJournal({
        date: '2026-12-09',
        concept: 'Aporte',
        debitAccount: '1101',
        creditAccount: '3101',
        amount: 100,
      })
      .subscribe();
    const journal = httpMock.expectOne(`${BASE}/finanzas/asientos`);
    expect(journal.request.method).toBe('POST');
    expect(journal.request.body).toMatchObject({ concepto: 'Aporte' });
    journal.flush(JOURNAL);

    service.annulJournal('j-1').subscribe();
    const annul = httpMock.expectOne(`${BASE}/finanzas/asientos/j-1/anular`);
    expect(annul.request.method).toBe('POST');
    annul.flush(JOURNAL);
  });

  it('debe cargar libro, tablero, proyecciones y equilibrio', () => {
    build();

    service.getLedger('1101').subscribe();
    httpMock.expectOne(`${BASE}/finanzas/libro-mayor/1101`).flush({
      cuenta: ACCOUNT,
      saldo_inicial_cents: 0,
      saldo_final_cents: 10000,
      movimientos: [],
    });

    service.getDashboard().subscribe();
    httpMock
      .expectOne(`${BASE}/finanzas/tablero`)
      .flush({ periodo: '2026-12', kpis: { gmv_cents: 100 }, alertas: [] });

    service.listProjections().subscribe();
    httpMock.expectOne(`${BASE}/finanzas/proyecciones`).flush([]);

    service.getBreakEven().subscribe();
    httpMock
      .expectOne(`${BASE}/finanzas/punto-equilibrio`)
      .flush({ punto_equilibrio_caja_cents: 100000 });
  });

  it('debe rechazar respuestas inválidas', () => {
    build();
    const errors: string[] = [];

    service.createAccount({ code: '1', name: 'X', type: 'ACTIVO', nature: 'DEUDORA' }).subscribe({
      error: (error: Error) => errors.push(error.message),
    });
    httpMock.expectOne(`${BASE}/finanzas/cuentas`).flush({ codigo: '1' });

    service
      .createJournal({
        date: '2026-12-09',
        concept: 'X',
        debitAccount: '1',
        creditAccount: '2',
        amount: 1,
      })
      .subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/finanzas/asientos`).flush({ id: 'j-1' });

    service.getDashboard().subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/finanzas/tablero`).flush({});

    expect(errors).toEqual([
      'No se pudo interpretar la cuenta.',
      'No se pudo interpretar el asiento.',
      'No se pudo interpretar el tablero.',
    ]);
  });

  it('debe traducir errores', () => {
    build();
    const boom = { status: 500, statusText: 'Server Error' };
    const errors: string[] = [];
    service.listAccounts().subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/finanzas/cuentas`).flush('boom', boom);
    service.getDashboard().subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne(`${BASE}/finanzas/tablero`).flush('boom', boom);
    expect(errors).toEqual([
      'No se pudieron cargar las cuentas.',
      'No se pudo cargar el tablero financiero.',
    ]);
  });
});
