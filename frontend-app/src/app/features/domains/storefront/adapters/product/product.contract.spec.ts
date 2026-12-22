import { environment } from '../../../../../../environments/environment';
import {
  adaptProductListFromBackend,
  adaptSingleProductFromBackend,
  adaptStorefrontFromBackend,
} from './product.adapter';
import {
  PRODUCT_LIST_ENVELOPE_FIXTURE,
  PRODUCT_SINGLE_ENVELOPE_FIXTURE,
  TIENDA_PUBLICA_FIXTURE,
} from '../fixtures/product.fixture';

// R-C-8: test de contrato contra un fixture realista versionado en el repo,
// no contra el backend en vivo. Si el shape cambia, el fixture cambia en el PR.
describe('product.contract', () => {
  describe('adaptProductListFromBackend con envelope { data, meta }', () => {
    it('debe normalizar la lista al modelo de dominio', () => {
      const products = adaptProductListFromBackend(PRODUCT_LIST_ENVELOPE_FIXTURE);

      expect(products).toHaveLength(2);
    });

    it('debe mapear snake_case y tipos string numéricos del primer producto', () => {
      const [first] = adaptProductListFromBackend(PRODUCT_LIST_ENVELOPE_FIXTURE);

      expect(first).toMatchObject({
        id: 101,
        name: 'Auriculares Quantum X',
        price: 299.9,
        originalPrice: 349.9,
        imageUrl: 'https://cdn.example.com/products/auriculares-x.jpg',
        category: 'Audio',
        stock: 12,
      });
    });

    it('debe aplanar la categoría anidada y conservar la galería', () => {
      const [first] = adaptProductListFromBackend(PRODUCT_LIST_ENVELOPE_FIXTURE);

      expect(first.category).toBe('Audio');
      expect(first.images).toHaveLength(2);
    });

    it('debe mapear nombres alternativos del segundo producto', () => {
      const [, second] = adaptProductListFromBackend(PRODUCT_LIST_ENVELOPE_FIXTURE);

      expect(second).toMatchObject({
        id: 102,
        name: 'Teclado Mecánico Q',
        price: 149.5,
        imageUrl: 'https://cdn.example.com/products/teclado-q.jpg',
        category: 'Periféricos',
        stock: 0,
      });
    });
  });

  describe('adaptSingleProductFromBackend con envelope { data }', () => {
    it('debe normalizar el producto individual al modelo de dominio', () => {
      const product = adaptSingleProductFromBackend(PRODUCT_SINGLE_ENVELOPE_FIXTURE);

      expect(product).toMatchObject({
        id: 'sku-200',
        name: 'Monitor UltraWide 34',
        price: 899,
        imageUrl: 'https://cdn.example.com/products/monitor-uw.jpg',
        category: 'Monitores',
        stock: 5,
      });
    });
  });
});

describe('product.contract · tienda pública', () => {
  it('debe normalizar TiendaPublicaResponseDto a tienda + productos', () => {
    const storefront = adaptStorefrontFromBackend(TIENDA_PUBLICA_FIXTURE);
    const origin = new URL(environment.apiUrl).origin;

    expect(storefront.store).toEqual({
      id: 'dc81527d-78ae-4bbc-bf69-0d884186a29a',
      vendorId: '',
      name: 'Tienda Ofertas',
      description: 'Productos de la empresa',
      contactEmail: 'hola@tienda-ofertas.test',
      contactPhone: '+505 8888 1234',
      address: 'Calle Principal #10',
      city: 'Managua',
      department: 'Managua',
      country: 'Nicaragua',
      slug: 'tienda-ofertas',
      logoObjectId: 'logo-uuid',
      logoUrl: `${origin}/api/v2/storage/public/objetos/logo-uuid`,
      template: 'boutique',
      theme: {
        colorPrimario: '#111827',
        colorSecundario: '#F59E0B',
        colorAcento: '#0EA5E9',
        colorFondo: '#FFF7ED',
        colorTexto: '#1F2937',
        fuente: 'poppins',
        radioBordes: 16,
        modo: 'oscuro',
      },
      personalizationOrigin: { plantilla: 'tienda', tema: 'empresa' },
      heroTitle: 'Moda que se siente',
      heroSubtitle: 'Nueva colección 2026',
      heroCtaText: 'Ver catálogo',
      heroCtaUrl: '/tienda/tienda-ofertas/shop',
      seoTitle: 'Tienda Ofertas — Moda',
      seoDescription: 'Ropa y accesorios en Nicaragua.',
      seoImageObjectId: 'seo-uuid',
      seoImageUrl: `${origin}/api/v2/storage/public/objetos/seo-uuid`,
      sections: [
        { tipo: 'hero', visible: true, orden: 0 },
        { tipo: 'ofertas', visible: false, orden: 1 },
        { tipo: 'destacados', visible: true, orden: 2 },
      ],
      about: 'Somos una tienda familiar.',
      policies: {
        envio: 'Entrega en 24–48 h',
        devolucion: '30 días',
        privacidad: 'No compartimos tus datos',
      },
      socials: [
        { red: 'instagram', url: 'https://instagram.com/tienda-ofertas' },
        { red: 'whatsapp', url: 'https://wa.me/50588888888' },
      ],
      announcement: 'Envío gratis este mes',
      announcementLink: '/tienda/tienda-ofertas/shop',
      announcementActive: true,
      createdAt: '2026-10-21T21:20:00.000Z',
      updatedAt: '2026-10-21T21:20:00.000Z',
    });
    expect(storefront.products).toHaveLength(1);
    expect(storefront.products[0]).toMatchObject({
      id: 'be644b6e-ef1d-49d2-a79c-4077c2d77a07',
      itemId: 'c13a201e-060e-4f05-87ae-2e24871b95b2',
      name: 'Producto Oferta',
      description: 'Teclado mecánico',
      category: 'Periféricos',
      price: 125,
      stock: 10,
    });
  });
});
