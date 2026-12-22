import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DEFAULT_STORE_THEME } from '@domains/storefront/public-api';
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

  const data = {
    name: 'Tienda Renovada',
    description: 'Nueva descripción',
    contactEmail: 'hola@tienda.test',
    contactPhone: '+505 8888 0000',
    address: 'Calle 1 #100',
    city: 'Managua',
    department: 'Managua',
    country: 'Nicaragua',
    latitude: 12.1364,
    longitude: -86.2514,
  };

  const content = {
    about: 'Nueva historia',
    announcement: 'Hola',
    announcementLink: '/x',
    announcementActive: false,
    policies: { envio: '24h', devolucion: '', privacidad: 'Privacidad' },
    socials: [{ red: 'instagram' as const, url: 'https://instagram.com/tienda' }],
    sections: [{ tipo: 'hero' as const, visible: true, orden: 0 }],
  };

  const personalization = {
    template: 'boutique' as const,
    theme: { ...DEFAULT_STORE_THEME, radioBordes: 16, fuente: 'poppins' as const },
    heroTitle: 'Hero',
    heroSubtitle: 'Sub',
    heroCtaText: 'Ver',
    heroCtaUrl: '/tienda/t-1/shop',
    seoTitle: 'SEO',
    seoDescription: 'Desc',
    seoImageObjectId: 'seo-1',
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

  it('debe actualizar slug y contenido con el body exacto', () => {
    build();
    let slug = '';
    let about = '';

    service.updateSlug('t-1', 'nuevo-slug').subscribe((profile) => (slug = profile.slug));
    const slugRequest = httpMock.expectOne('https://api.test/tiendas/t-1/slug');
    expect(slugRequest.request.method).toBe('PATCH');
    expect(slugRequest.request.body).toEqual({ slug: 'nuevo-slug' });
    slugRequest.flush({ ...store, slug: 'nuevo-slug' });

    service.updateContent('t-1', content).subscribe((profile) => (about = profile.about));
    const contentRequest = httpMock.expectOne('https://api.test/tiendas/t-1/contenido');
    expect(contentRequest.request.method).toBe('PATCH');
    expect(contentRequest.request.body).toEqual({
      sobre_nosotros: 'Nueva historia',
      anuncio_texto: 'Hola',
      anuncio_enlace: '/x',
      anuncio_activo: false,
      politicas: { envio: '24h', devolucion: '', privacidad: 'Privacidad' },
      redes: [{ red: 'instagram', url: 'https://instagram.com/tienda' }],
      secciones: [{ tipo: 'hero', visible: true, orden: 0 }],
    });
    contentRequest.flush({ ...store, sobre_nosotros: 'Nueva historia' });

    expect(slug).toBe('nuevo-slug');
    expect(about).toBe('Nueva historia');
  });

  it('debe actualizar los datos y contacto con PATCH /tiendas/:id', () => {
    build();
    let description = '';

    service
      .updateData('t-1', { ...data, name: '  Tienda Renovada  ', latitude: null, longitude: null })
      .subscribe((profile) => (description = profile.description));
    const request = httpMock.expectOne('https://api.test/tiendas/t-1');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({
      nombre: 'Tienda Renovada',
      descripcion: 'Nueva descripción',
      correo_contacto: 'hola@tienda.test',
      telefono: '+505 8888 0000',
      direccion: 'Calle 1 #100',
      ciudad: 'Managua',
      departamento: 'Managua',
      pais: 'Nicaragua',
      latitud: null,
      longitud: null,
    });
    request.flush({ ...store, descripcion: 'Nueva descripción' });

    expect(description).toBe('Nueva descripción');
  });

  it('debe actualizar la personalización con snake_case y permitir null', () => {
    build();
    let title = '';

    service
      .updatePersonalization('t-1', {
        ...personalization,
        theme: null,
        template: null,
      })
      .subscribe((profile) => (title = profile.name));
    const request = httpMock.expectOne('https://api.test/tiendas/t-1/personalizacion');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({
      plantilla: null,
      tema: null,
      hero_titulo: 'Hero',
      hero_subtitulo: 'Sub',
      hero_cta_texto: 'Ver',
      hero_cta_url: '/tienda/t-1/shop',
      seo_titulo: 'SEO',
      seo_descripcion: 'Desc',
      seo_imagen_objeto_id: 'seo-1',
    });
    request.flush({ ...store, nombre: 'Tienda actualizada' });

    expect(title).toBe('Tienda actualizada');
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
      .updateData('t-1', data)
      .subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock
      .expectOne('https://api.test/tiendas/t-1')
      .flush('boom', { status: 500, statusText: 'Server Error' });

    service
      .updateContent('t-1', content)
      .subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock
      .expectOne('https://api.test/tiendas/t-1/contenido')
      .flush('boom', { status: 500, statusText: 'Server Error' });

    service
      .updatePersonalization('t-1', personalization)
      .subscribe({ error: (error: Error) => errors.push(error.message) });
    httpMock
      .expectOne('https://api.test/tiendas/t-1/personalizacion')
      .flush('boom', { status: 500, statusText: 'Server Error' });

    expect(errors).toEqual([
      'No se pudo interpretar la tienda.',
      'Slug ocupado.',
      'No se pudieron actualizar los datos de la tienda.',
      'No se pudo actualizar el contenido.',
      'No se pudo actualizar la personalización.',
    ]);
  });
});
