import { DEFAULT_STORE_THEME } from '@domains/storefront/public-api';
import { adaptVendorStoreProfileFromBackend } from './vendor-store-profile.adapter';

describe('vendor-store-profile.adapter', () => {
  it('normaliza la tienda plana del backend', () => {
    const profile = adaptVendorStoreProfileFromBackend({
      id: 't-1',
      nombre: 'Tienda Demo',
      slug: 'tienda-demo',
      descripcion: 'Storefront',
      sobre_nosotros: 'Somos una tienda',
      anuncio_texto: 'Oferta',
      anuncio_enlace: '/promo',
      anuncio_activo: true,
      plantilla: 'boutique',
      tema: {
        color_primario: '#111827',
        color_secundario: '#F59E0B',
        color_acento: '#10B981',
        color_fondo: '#FFFFFF',
        color_texto: '#111827',
        fuente: 'poppins',
        radio_bordes: 16,
        modo: 'auto',
      },
      origen_personalizacion: { plantilla: 'tienda', tema: 'empresa' },
      secciones: [
        { tipo: 'destacados', visible: true, orden: 1 },
        { tipo: 'hero', visible: false, orden: 0 },
      ],
      politicas: { envio: '24h', devolucion: '30d', privacidad: 'Privacidad' },
      redes: [{ red: 'instagram', url: 'https://instagram.com/tienda' }],
      hero_titulo: 'Hero',
      hero_subtitulo: 'Sub',
      hero_cta_texto: 'Ver',
      hero_cta_url: '/tienda/t-1/shop',
      seo_titulo: 'SEO',
      seo_descripcion: 'Desc SEO',
      seo_imagen_objeto_id: 'seo-1',
      seo_imagen_url: '/api/v2/storage/public/objetos/seo-1',
    });

    expect(profile).toEqual({
      id: 't-1',
      name: 'Tienda Demo',
      slug: 'tienda-demo',
      description: 'Storefront',
      about: 'Somos una tienda',
      announcement: 'Oferta',
      announcementLink: '/promo',
      announcementActive: true,
      sections: [
        { tipo: 'hero', visible: false, orden: 0 },
        { tipo: 'destacados', visible: true, orden: 1 },
      ],
      policies: { envio: '24h', devolucion: '30d', privacidad: 'Privacidad' },
      socials: [{ red: 'instagram', url: 'https://instagram.com/tienda' }],
      template: 'boutique',
      theme: {
        colorPrimario: '#111827',
        colorSecundario: '#F59E0B',
        colorAcento: '#10B981',
        colorFondo: '#FFFFFF',
        colorTexto: '#111827',
        fuente: 'poppins',
        radioBordes: 16,
        modo: 'auto',
      },
      personalizationOrigin: { plantilla: 'tienda', tema: 'empresa' },
      heroTitle: 'Hero',
      heroSubtitle: 'Sub',
      heroCtaText: 'Ver',
      heroCtaUrl: '/tienda/t-1/shop',
      seoTitle: 'SEO',
      seoDescription: 'Desc SEO',
      seoImageObjectId: 'seo-1',
      seoImageUrl: 'http://localhost:8080/api/v2/storage/public/objetos/seo-1',
    });
  });

  it('acepta el contenido anidado y rellena valores por defecto', () => {
    const profile = adaptVendorStoreProfileFromBackend({
      id: 't-1',
      nombre: 'Tienda Demo',
      contenido: {
        sobre_nosotros: 'Anidado',
        anuncio_activo: true,
        secciones: [],
      },
      tema: { color_primario: 'invalido', radio_bordes: 99 },
    });

    expect(profile).toMatchObject({
      about: 'Anidado',
      announcementActive: true,
      slug: '',
      announcement: '',
      template: 'clasica',
      sections: [],
      socials: [],
      policies: { envio: '', devolucion: '', privacidad: '' },
      personalizationOrigin: { plantilla: 'defecto', tema: 'defecto' },
      seoImageObjectId: null,
      seoImageUrl: null,
    });
    expect(profile?.theme).toEqual({ ...DEFAULT_STORE_THEME, radioBordes: 32 });
  });

  it('devuelve null si faltan id o nombre', () => {
    expect(adaptVendorStoreProfileFromBackend(null)).toBeNull();
    expect(adaptVendorStoreProfileFromBackend({ nombre: 'Sin id' })).toBeNull();
    expect(adaptVendorStoreProfileFromBackend({ id: 't-1' })).toBeNull();
  });
});
