import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../../../environments/environment';
import { firstValueFrom } from 'rxjs';
import { ReviewsService } from './reviews.service';

const BASE = 'https://api.test';
const REVIEW = {
  id: 'r-1',
  item_id: 'p-1',
  calificacion: 5,
  comentario: 'Muy bueno',
  compra_verificada: true,
  creado_en: '2026-01-02T10:00:00Z',
};

describe('ReviewsService', () => {
  let service: ReviewsService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReviewsService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => {
    environment.apiUrl = BASE;
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
    httpMock.verify();
  });

  it('debe listar reseñas públicas y crear una reseña', async () => {
    build();

    const pagePromise = firstValueFrom(service.listPublic('p-1', 1, 20));
    httpMock
      .expectOne(`${BASE}/tienda/items/p-1/resenas?pagina=1&limite=20`)
      .flush({ items: [REVIEW], total: 1, promedio: 5 });
    const page = await pagePromise;

    const createPromise = firstValueFrom(
      service.create({ itemId: 'p-1', rating: 5, comment: 'Muy bueno', orderId: 'o-1' }),
    );
    const request = httpMock.expectOne(`${BASE}/comprador/resenas`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toMatchObject({
      item_id: 'p-1',
      order_id: 'o-1',
      calificacion: 5,
    });
    request.flush(REVIEW);
    await createPromise;

    expect(page.total).toBe(1);
  });

  it('debe traducir errores y respuestas inválidas', () => {
    build();
    const errors: string[] = [];

    service
      .listPublic('p-1', 1, 20)
      .subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock
      .expectOne(`${BASE}/tienda/items/p-1/resenas?pagina=1&limite=20`)
      .flush('boom', { status: 500, statusText: 'Server Error' });

    service.create({ itemId: 'p-1', rating: 5, comment: 'x' }).subscribe({
      error: (error: Error) => errors.push(error.message),
    });
    httpMock
      .expectOne(`${BASE}/comprador/resenas`)
      .flush({ mensaje: 'Compra no verificada.' }, { status: 409, statusText: 'Conflict' });

    expect(errors).toEqual(['No se pudieron cargar.', 'Compra no verificada.']);
  });
});
