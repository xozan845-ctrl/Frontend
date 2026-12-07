import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { CompanyImageService } from './company-image.service';
import { environment } from '../../../../../../environments/environment';
import { STORAGE_REPOSITORY } from '../../../file-storage/public-api';
import type { StorageObject, StorageRepository } from '../../../file-storage/public-api';

describe('CompanyImageService', () => {
  let service: CompanyImageService;
  let httpMock: HttpTestingController;
  let storage: StorageRepository;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    storage = {
      bucket: vi.fn(),
      objects: vi.fn(),
      requestUpload: vi.fn(() =>
        of({
          objectId: 'obj-1',
          bucket: 'bucket',
          key: 'productos/foto.png',
          uploadUrl: 'https://upload.test/foto',
          method: 'PUT',
          headers: {},
          expiresAt: '',
          maxBytes: 1000,
        }),
      ),
      uploadToUrl: vi.fn(() => of(undefined)),
      confirm: vi.fn(() => of({} as StorageObject)),
      download: vi.fn(),
      delete: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: STORAGE_REPOSITORY, useValue: storage },
      ],
    });
    service = TestBed.inject(CompanyImageService);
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

  it('debe subir la imagen a storage y asociarla al item', () => {
    build();
    const file = new File(['x'], 'foto.png', { type: 'image/png' });
    let image: unknown;

    service.upload('p-1', file, 0).subscribe((value) => (image = value));

    expect(storage.requestUpload).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'foto.png', folder: 'productos', isPublic: true }),
    );
    expect(storage.uploadToUrl).toHaveBeenCalled();
    expect(storage.confirm).toHaveBeenCalledWith('obj-1');

    const request = httpMock.expectOne('https://api.test/catalog/items/p-1/imagenes');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      objeto_id: 'obj-1',
      orden: 0,
      es_principal: true,
    });
    request.flush({ data: { id: 'img-1', objeto_id: 'obj-1', orden: 0, es_principal: true } });

    expect(image).toMatchObject({ id: 'img-1', objectId: 'obj-1', isMain: true });
  });

  it('debe eliminar una imagen del item', () => {
    build();
    service.remove('p-1', 'img-1').subscribe();
    const request = httpMock.expectOne('https://api.test/catalog/items/p-1/imagenes/img-1');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
  });

  it('debe traducir errores de subida y borrado', () => {
    build();
    let error: Error | undefined;
    const file = new File(['x'], 'foto.png', { type: 'image/png' });

    vi.mocked(storage.requestUpload).mockReturnValueOnce(
      throwError(() => new Error('falló storage')),
    );
    service.upload('p-1', file, 0).subscribe({ error: (err: Error) => (error = err) });
    expect(error?.message).toBe('falló storage');

    service.remove('p-1', 'img-1').subscribe({ error: (err: Error) => (error = err) });
    httpMock
      .expectOne('https://api.test/catalog/items/p-1/imagenes/img-1')
      .flush('boom', { status: 500, statusText: 'Server Error' });
    expect(error?.message).toBe('No se pudo eliminar la imagen.');
  });

  it('debe rechazar respuestas sin id y fallos de storage', () => {
    build();
    const file = new File(['x'], 'foto.png', { type: 'image/png' });
    let error: Error | undefined;

    service.upload('p-1', file, 1).subscribe({ error: (err: Error) => (error = err) });
    httpMock
      .expectOne('https://api.test/catalog/items/p-1/imagenes')
      .flush({ data: { objeto_id: 'obj-1' } });
    expect(error?.message).toBe('No se pudo interpretar la imagen.');

    vi.mocked(storage.uploadToUrl).mockReturnValueOnce(throwError(() => new Error('falló subida')));
    service.upload('p-1', file, 0).subscribe({ error: (err: Error) => (error = err) });
    expect(error?.message).toBe('falló subida');
  });

  it('debe rechazar una respuesta nula y fallos al confirmar', () => {
    build();
    const file = new File(['x'], 'foto.png', { type: 'image/png' });
    let error: Error | undefined;

    service.upload('p-1', file, 0).subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/p-1/imagenes').flush({ data: null });
    expect(error?.message).toBe('No se pudo interpretar la imagen.');

    vi.mocked(storage.confirm).mockReturnValueOnce(throwError(() => new Error('falló confirmar')));
    service.upload('p-1', file, 0).subscribe({ error: (err: Error) => (error = err) });
    expect(error?.message).toBe('falló confirmar');
  });

  it('debe usar image/png sin content-type y orden por defecto', () => {
    build();
    const file = new File(['x'], 'foto.bin', { type: '' });
    let image: unknown;

    service.upload('p-1', file, 2).subscribe((value) => (image = value));
    expect(storage.requestUpload).toHaveBeenCalledWith(
      expect.objectContaining({ contentType: 'image/png' }),
    );
    httpMock
      .expectOne('https://api.test/catalog/items/p-1/imagenes')
      .flush({ data: { id: 'img-2', objeto_id: 'obj-1' } });
    expect(image).toMatchObject({ id: 'img-2', order: 0, isMain: false });
  });

  it('debe rechazar una respuesta no objeto', () => {
    build();
    const file = new File(['x'], 'foto.png', { type: 'image/png' });
    let error: Error | undefined;

    service.upload('p-1', file, 0).subscribe({ error: (err: Error) => (error = err) });
    httpMock.expectOne('https://api.test/catalog/items/p-1/imagenes').flush(null);
    expect(error?.message).toBe('No se pudo interpretar la imagen.');
  });
});
