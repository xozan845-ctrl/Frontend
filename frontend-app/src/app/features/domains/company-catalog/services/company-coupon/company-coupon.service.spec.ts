import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CompanyCouponService } from './company-coupon.service';
import { environment } from '../../../../../../environments/environment';
import type { CompanyCouponFormValue } from '../../models/company-coupon.model';

const FORM: CompanyCouponFormValue = {
  code: 'VERANO-25',
  name: 'Verano',
  type: 'porcentaje',
  value: '10',
  minPurchase: '',
  maxDiscount: '',
  maxUses: null,
  from: '2026-12-01',
  to: '2026-12-31',
  active: true,
};

describe('CompanyCouponService', () => {
  let service: CompanyCouponService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CompanyCouponService);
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

  it('debe listar, crear, actualizar y eliminar cupones', () => {
    build();

    service.list().subscribe();
    httpMock
      .expectOne('https://api.test/catalog/cupones')
      .flush({ data: [{ id: 'c-1', codigo: 'VERANO-25', nombre: 'Verano' }] });

    service.create(FORM).subscribe();
    const create = httpMock.expectOne('https://api.test/catalog/cupones');
    expect(create.request.method).toBe('POST');
    create.flush({ data: { id: 'c-2', codigo: 'VERANO-25', nombre: 'Verano' } });

    service.update('c-2', FORM).subscribe();
    const update = httpMock.expectOne('https://api.test/catalog/cupones/c-2');
    expect(update.request.method).toBe('PATCH');
    update.flush({ data: { id: 'c-2', codigo: 'VERANO-25', nombre: 'Verano' } });

    service.remove('c-2').subscribe();
    const remove = httpMock.expectOne('https://api.test/catalog/cupones/c-2');
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });

  it('debe traducir errores y rechazar respuestas sin id', () => {
    build();
    let error: Error | undefined;
    const boom = { status: 500, statusText: 'Server Error' };

    service.list().subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/cupones').flush('boom', boom);
    expect(error?.message).toBe('No se pudieron cargar los cupones.');

    service.create(FORM).subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/cupones').flush({ data: { nombre: 'sin id' } });
    expect(error?.message).toBe('No se pudo interpretar el cupón.');

    service.update('c-1', FORM).subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/cupones/c-1').flush('boom', boom);
    expect(error?.message).toBe('No se pudo actualizar el cupón.');

    service.remove('c-1').subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/cupones/c-1').flush('boom', boom);
    expect(error?.message).toBe('No se pudo eliminar el cupón.');
  });
});
