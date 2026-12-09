import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { VendorStoreProfileService } from './vendor-store-profile.service';
import { environment } from '../../../../../../environments/environment';

describe('VendorStoreProfileService', () => {
  let service: VendorStoreProfileService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(VendorStoreProfileService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  const store = {
    id: 't-1',
    nombre: 'Tienda Demo',
    slug: 'tienda-demo',
    descripcion: 'Storefront',
    sobre_nosotros: 'Somos',
    anuncio_texto: 'Oferta',
    anuncio_enlace: '/promo',
    anuncio_activo: true,
  };

  beforeEach(() => {
    environment.apiUrl = 'https://api.test';
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
    httpMock.verify();
  });

  it('debe cargar el perfil de la tienda', () => {
    build();
    let name = '';

    service.getProfile().subscribe((profile) => (name = profile.name));
    httpMock.expectOne('https://api.test/vendedores/me/tienda').flush(store);

    expect(name).toBe('Tienda Demo');
  });

  it('debe actualizar slug y contenido', () => {
    build();
    let slug = '';
    let about = '';

    service.updateSlug('t-1', 'nuevo-slug').subscribe((profile) => (slug = profile.slug));
    const slugRequest = httpMock.expectOne('https://api.test/tiendas/t-1/slug');
    expect(slugRequest.request.method).toBe('PATCH');
    expect(slugRequest.request.body).toEqual({ slug: 'nuevo-slug' });
    slugRequest.flush({ ...store, slug: 'nuevo-slug' });

    service
      .updateContent('t-1', {
        about: 'Nueva historia',
        announcement: 'Hola',
        announcementLink: '/x',
        announcementActive: false,
      })
      .subscribe((profile) => (about = profile.about));
    const contentRequest = httpMock.expectOne('https://api.test/tiendas/t-1/contenido');
    expect(contentRequest.request.body).toEqual({
      sobre_nosotros: 'Nueva historia',
      anuncio_texto: 'Hola',
      anuncio_enlace: '/x',
      anuncio_activo: false,
    });
    contentRequest.flush({ ...store, sobre_nosotros: 'Nueva historia' });

    expect(slug).toBe('nuevo-slug');
    expect(about).toBe('Nueva historia');
  });

  it('debe traducir errores y respuestas inválidas', () => {
    build();
    const errors: string[] = [];

    service.getProfile().subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock.expectOne('https://api.test/vendedores/me/tienda').flush({ sin: 'id' });

    service
      .updateSlug('t-1', 'x')
      .subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock
      .expectOne('https://api.test/tiendas/t-1/slug')
      .flush({ mensaje: 'Slug ocupado.' }, { status: 409, statusText: 'Conflict' });

    service
      .updateContent('t-1', {
        about: '',
        announcement: '',
        announcementLink: '',
        announcementActive: false,
      })
      .subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock
      .expectOne('https://api.test/tiendas/t-1/contenido')
      .flush('boom', { status: 500, statusText: 'Server Error' });

    expect(errors).toEqual([
      'No se pudo interpretar la tienda.',
      'Slug ocupado.',
      'No se pudo actualizar el contenido.',
    ]);
  });
});
