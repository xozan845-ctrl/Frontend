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
    });
  });

  it('acepta el contenido anidado y rellena valores por defecto', () => {
    const profile = adaptVendorStoreProfileFromBackend({
      id: 't-1',
      nombre: 'Tienda Demo',
      contenido: { sobre_nosotros: 'Anidado', anuncio_activo: true },
    });

    expect(profile).toMatchObject({
      about: 'Anidado',
      announcementActive: true,
      slug: '',
      announcement: '',
    });
  });

  it('devuelve null si faltan id o nombre', () => {
    expect(adaptVendorStoreProfileFromBackend(null)).toBeNull();
    expect(adaptVendorStoreProfileFromBackend({ nombre: 'Sin id' })).toBeNull();
    expect(adaptVendorStoreProfileFromBackend({ id: 't-1' })).toBeNull();
  });
});
