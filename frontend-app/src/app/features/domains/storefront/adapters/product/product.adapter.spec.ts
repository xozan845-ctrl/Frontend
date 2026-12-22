import { environment } from '../../../../../../environments/environment';
import {
  adaptProductFromBackend,
  adaptProductListFromBackend,
  adaptSingleProductFromBackend,
  adaptStoreFromBackend,
  adaptStorefrontFromBackend,
  buildCatalogLookup,
} from './product.adapter';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30';

describe('product.adapter', () => {
  describe('adaptProductFromBackend', () => {
    it('debe devolver un producto por defecto cuando recibe un valor no válido', () => {
      const product = adaptProductFromBackend(null);

      expect(product.name).toBe('Producto sin nombre');
      expect(product.price).toBe(0);
      expect(product.category).toBe('General');
      expect(product.stock).toBe(0);
      expect(product.imageUrl).toContain(FALLBACK_IMAGE);
    });

    it('debe mapear un producto en camelCase', () => {
      const product = adaptProductFromBackend({
        id: 7,
        name: 'Teclado',
        description: 'Mecánico',
        price: 99.5,
        originalPrice: 120,
        imageUrl: 'https://img/teclado.png',
        category: 'Periféricos',
        stock: 3,
      });

      expect(product).toMatchObject({
        id: 7,
        name: 'Teclado',
        description: 'Mecánico',
        price: 99.5,
        originalPrice: 120,
        imageUrl: 'https://img/teclado.png',
        category: 'Periféricos',
        stock: 3,
      });
    });

    it('debe mapear un producto en snake_case con nombres alternativos', () => {
      const product = adaptProductFromBackend({
        product_id: 'abc',
        product_name: 'Mouse',
        details: 'Inalámbrico',
        unit_price: '49.99',
        image_url: 'https://img/mouse.png',
        category_name: 'Periféricos',
        stock_quantity: '8',
      });

      expect(product.id).toBe('abc');
      expect(product.name).toBe('Mouse');
      expect(product.description).toBe('Inalámbrico');
      expect(product.price).toBeCloseTo(49.99, 2);
      expect(product.category).toBe('Periféricos');
      expect(product.stock).toBe(8);
    });

    it('debe ignorar el precio original cuando no es mayor al precio actual', () => {
      const product = adaptProductFromBackend({ price: 100, originalPrice: 80 });

      expect(product.originalPrice).toBeUndefined();
    });

    it('debe extraer la categoría cuando viene como objeto', () => {
      const product = adaptProductFromBackend({ category: { name: 'Audio' } });

      expect(product.category).toBe('Audio');
    });

    it('debe derivar el stock desde inventory, quantity o in_stock', () => {
      expect(adaptProductFromBackend({ inventory: 4 }).stock).toBe(4);
      expect(adaptProductFromBackend({ quantity: 6 }).stock).toBe(6);
      expect(adaptProductFromBackend({ in_stock: true }).stock).toBe(10);
      expect(adaptProductFromBackend({ in_stock: false }).stock).toBe(0);
    });

    it('debe usar stock 10 por defecto y la imagen principal en la galería', () => {
      const product = adaptProductFromBackend({ name: 'Genérico' });

      expect(product.stock).toBe(10);
      expect(product.images).toEqual([product.imageUrl]);
    });
  });

  describe('adaptProductListFromBackend', () => {
    it('debe normalizar una lista plana o envuelta en data/items/results', () => {
      expect(adaptProductListFromBackend([{ id: 1 }])).toHaveLength(1);
      expect(adaptProductListFromBackend({ data: [{ id: 1 }, { id: 2 }] })).toHaveLength(2);
      expect(adaptProductListFromBackend({ items: [{ id: 1 }] })).toHaveLength(1);
      expect(adaptProductListFromBackend({ results: [{ id: 1 }] })).toHaveLength(1);
    });

    it('debe devolver un arreglo vacío cuando no hay datos', () => {
      expect(adaptProductListFromBackend(null)).toEqual([]);
    });
  });

  describe('adaptSingleProductFromBackend', () => {
    it('debe desenvolver un producto envuelto en data', () => {
      const product = adaptSingleProductFromBackend({ data: { id: 5, name: 'Monitor' } });

      expect(product.id).toBe(5);
      expect(product.name).toBe('Monitor');
    });

    it('debe aceptar un producto directo', () => {
      const product = adaptSingleProductFromBackend({ id: 6, name: 'Webcam' });

      expect(product.name).toBe('Webcam');
    });
  });

  describe('adaptStoreFromBackend', () => {
    it('debe mapear la tienda del backend (snake_case)', () => {
      const store = adaptStoreFromBackend({
        id: 't-1',
        vendedor_id: 'v-1',
        nombre: 'Mi Tienda',
        descripcion: 'Demo',
      });

      expect(store).toEqual({
        id: 't-1',
        vendorId: 'v-1',
        name: 'Mi Tienda',
        description: 'Demo',
      });
    });

    it('debe devolver null si no hay id o el valor no es válido', () => {
      expect(adaptStoreFromBackend(null)).toBeNull();
      expect(adaptStoreFromBackend({ nombre: 'Sin id' })).toBeNull();
    });

    it('debe mapear el contrato completo snake_case de la tienda pública', () => {
      const store = adaptStoreFromBackend({
        id: 't-1',
        vendedor_id: 'v-1',
        nombre: 'Mi Tienda',
        descripcion: 'Demo',
        correo_contacto: 'hola@tienda.test',
        telefono: '+505 8888 0000',
        direccion: 'Calle 1 #100',
        ciudad: 'Managua',
        departamento: 'Managua',
        pais: 'Nicaragua',
        slug: 'mi-tienda',
        logo_objeto_id: 'logo-1',
        logo_url: '/api/v2/storage/public/objetos/logo-1',
        background_objeto_id: 'fondo-1',
        background_media_type: 'imagen',
        background_url: '/api/v2/storage/public/objetos/fondo-1',
        background_activo: true,
        plantilla: 'minimal',
        tema: {
          color_primario: '#abcdef',
          color_secundario: '#123',
          color_acento: '#11223344',
          color_fondo: '#fff',
          color_texto: '#000',
          fuente: 'playfair',
          radio_bordes: 24,
          modo: 'auto',
        },
        origen_personalizacion: { plantilla: 'empresa', tema: 'plataforma' },
        hero_titulo: 'Título',
        hero_subtitulo: 'Subtítulo',
        hero_cta_texto: 'Ir',
        hero_cta_url: '/tienda/t-1/shop',
        seo_titulo: 'SEO',
        seo_descripcion: 'Descripción SEO',
        seo_imagen_objeto_id: 'seo-1',
        seo_imagen_url: '/api/v2/storage/public/objetos/seo-1',
        secciones: [
          { tipo: 'redes', visible: true, orden: 3 },
          { tipo: 'hero', visible: false, orden: 1 },
          { tipo: 'invalida', visible: true, orden: 0 },
        ],
        sobre_nosotros: 'Historia',
        politicas: { envio: 'Envío', devolucion: 'Devolución' },
        redes: [
          { red: 'instagram', url: 'https://instagram.com/tienda' },
          { red: 'twitter', url: 'https://twitter.com/tienda' },
          { red: 'facebook', url: 'http://facebook.com/tienda' },
        ],
        anuncio_texto: 'Promo',
        anuncio_enlace: '/promo',
        anuncio_activo: true,
      });
      const origin = new URL(environment.apiUrl).origin;

      expect(store).toMatchObject({
        id: 't-1',
        vendorId: 'v-1',
        contactEmail: 'hola@tienda.test',
        contactPhone: '+505 8888 0000',
        address: 'Calle 1 #100',
        city: 'Managua',
        department: 'Managua',
        country: 'Nicaragua',
        slug: 'mi-tienda',
        logoObjectId: 'logo-1',
        logoUrl: `${origin}/api/v2/storage/public/objetos/logo-1`,
        template: 'minimal',
        theme: {
          colorPrimario: '#ABCDEF',
          colorSecundario: '#123',
          colorAcento: '#11223344',
          colorFondo: '#FFF',
          colorTexto: '#000',
          fuente: 'playfair',
          radioBordes: 24,
          modo: 'auto',
        },
        personalizationOrigin: { plantilla: 'empresa', tema: 'plataforma' },
        heroTitle: 'Título',
        heroCtaUrl: '/tienda/t-1/shop',
        seoImageUrl: `${origin}/api/v2/storage/public/objetos/seo-1`,
        sections: [
          { tipo: 'hero', visible: false, orden: 1 },
          { tipo: 'redes', visible: true, orden: 3 },
        ],
        about: 'Historia',
        policies: { envio: 'Envío', devolucion: 'Devolución', privacidad: '' },
        socials: [{ red: 'instagram', url: 'https://instagram.com/tienda' }],
        announcement: 'Promo',
        announcementLink: '/promo',
        announcementActive: true,
      });
      expect(store?.background?.objectId).toBe('fondo-1');
    });

    it('debe usar defaults de tema y filtrar secciones/redes inválidas', () => {
      const store = adaptStoreFromBackend({
        id: 't-2',
        nombre: 'Tienda',
        plantilla: 'desconocida',
        tema: {
          color_primario: 'rojo',
          fuente: 'comic-sans',
          radio_bordes: 99,
          modo: 'otro',
        },
        secciones: [
          { tipo: 'hero', visible: true, orden: '2' },
          { tipo: 'hero', visible: false, orden: 0 },
          { tipo: 'invalida', visible: true, orden: 0 },
          { tipo: 'redes', visible: 'no', orden: -4 },
        ],
        redes: [{ red: 'instagram' }, { red: 'otra', url: 'https://example.com' }],
      });

      expect(store?.template).toBe('clasica');
      expect(store?.theme).toEqual({
        colorPrimario: '#1F2937',
        colorSecundario: '#F59E0B',
        colorAcento: '#10B981',
        colorFondo: '#FFFFFF',
        colorTexto: '#111827',
        fuente: 'system',
        radioBordes: 32,
        modo: 'claro',
      });
      expect(store?.sections).toEqual([
        { tipo: 'redes', visible: true, orden: 0 },
        { tipo: 'hero', visible: true, orden: 2 },
      ]);
      expect(store?.socials).toEqual([{ red: 'otra', url: 'https://example.com' }]);
      expect(store?.theme).toBeDefined();
    });

    it('debe mapear background_movil y derivar sus URLs cuando faltan', () => {
      const store = adaptStoreFromBackend({
        id: 't-3',
        nombre: 'Tienda',
        background_movil_objeto_id: 'movil-1',
        background_movil_media_type: 'imagen',
        background_movil_activo: true,
      });
      const origin = new URL(environment.apiUrl).origin;

      expect(store?.backgroundMobile).toMatchObject({
        objectId: 'movil-1',
        mediaType: 'imagen',
        url: `${origin}/api/v2/storage/public/objetos/movil-1`,
        active: true,
      });
    });
  });

  describe('normalización de fondo y tema de tienda', () => {
    it('debe normalizar fondo de escritorio tipo video con poster y overlay string', () => {
      const store = adaptStoreFromBackend({
        id: 't-bg',
        nombre: 'Tienda',
        background_objeto_id: 'video-1',
        background_media_type: 'video',
        background_url: '/api/v2/storage/public/objetos/video-1.webm',
        background_poster_objeto_id: 'poster-1',
        background_poster_url: '/api/v2/storage/public/objetos/poster-1.jpg',
        background_alt: 'Fachada',
        background_overlay: '140',
        background_position: 'diagonal',
        background_activo: true,
      });
      const origin = new URL(environment.apiUrl).origin;

      expect(store?.background).toMatchObject({
        objectId: 'video-1',
        mediaType: 'video',
        url: `${origin}/api/v2/storage/public/objetos/video-1.webm`,
        posterObjectId: 'poster-1',
        posterUrl: `${origin}/api/v2/storage/public/objetos/poster-1.jpg`,
        alt: 'Fachada',
        overlay: 100,
        position: 'center',
        active: true,
      });
    });

    it('debe inferir fondo por extensión, poster derivado y tolerar camelCase', () => {
      const store = adaptStoreFromBackend({
        id: 't-bg-2',
        nombre: 'Tienda',
        backgroundObjectId: 'clip-2',
        backgroundUrl: 'https://cdn.test/clip.mp4',
        backgroundPosterObjectId: 'poster-2',
        backgroundOverlay: 25,
        backgroundPosition: 'top',
        backgroundActivo: true,
      });
      const origin = new URL(environment.apiUrl).origin;

      expect(store?.background).toMatchObject({
        mediaType: 'video',
        posterUrl: `${origin}/api/v2/storage/public/objetos/poster-2`,
        overlay: 25,
        position: 'top',
        active: true,
      });
    });

    it('debe usar background_movil de su propio bloque y derivar poster si falta', () => {
      const store = adaptStoreFromBackend({
        id: 't-bg-3',
        nombre: 'Tienda',
        background_movil_objeto_id: 'movil-2',
        background_movil_url: '/api/v2/storage/public/objetos/movil-2.jpg',
        background_movil_poster_objeto_id: 'movil-poster',
        background_movil_alt: 'Móvil',
        background_movil_overlay: 15,
        background_movil_position: 'bottom',
        background_movil_activo: false,
      });
      const origin = new URL(environment.apiUrl).origin;

      expect(store?.backgroundMobile).toMatchObject({
        objectId: 'movil-2',
        mediaType: 'imagen',
        url: `${origin}/api/v2/storage/public/objetos/movil-2.jpg`,
        posterUrl: `${origin}/api/v2/storage/public/objetos/movil-poster`,
        alt: 'Móvil',
        overlay: 15,
        position: 'bottom',
        active: false,
      });
    });

    it('debe tolerar temas, políticas y redes con tipos inválidos', () => {
      const store = adaptStoreFromBackend({
        id: 't-invalid',
        nombre: 'Tienda',
        tema: { color_primario: 123, fuente: 4, radio_bordes: 'no', modo: null },
        origen_personalizacion: { plantilla: 'otro', tema: null },
        politicas: null,
        redes: [
          { red: 'instagram', url: 'https://instagram.com/tienda' },
          { red: 'instagram', url: 'https://instagram.com/otra' },
          { red: 'facebook', url: 123 },
        ],
      });

      expect(store?.theme?.colorPrimario).toBe('#1F2937');
      expect(store?.theme?.fuente).toBe('system');
      expect(store?.theme?.radioBordes).toBe(12);
      expect(store?.theme?.modo).toBe('claro');
      expect(store?.personalizationOrigin).toEqual({
        plantilla: 'defecto',
        tema: 'defecto',
      });
      expect(store?.policies).toBeUndefined();
      expect(store?.socials).toEqual([{ red: 'instagram', url: 'https://instagram.com/tienda' }]);
    });
  });

  describe('adaptStorefrontFromBackend', () => {
    it('debe mapear tienda y ofertas de Core Engine', () => {
      const { store, products } = adaptStorefrontFromBackend({
        tienda: { id: 't-1', nombre: 'Mi Tienda', vendedor_id: 'v-1' },
        ofertas: [
          {
            id: 'of-1',
            producto_nombre: 'Teclado',
            precio_venta: '1380.00',
            stock: 10,
            sku: 'SKU-1',
          },
        ],
      });

      expect(store?.name).toBe('Mi Tienda');
      expect(products).toHaveLength(1);
      expect(products[0]).toMatchObject({ id: 'of-1', name: 'Teclado', price: 1380, stock: 10 });
    });

    it('debe tolerar respuestas sin tienda ni ofertas', () => {
      const { store, products } = adaptStorefrontFromBackend(null);

      expect(store).toBeNull();
      expect(products).toEqual([]);
    });

    it('debe enriquecer las ofertas con el catálogo (por item_id y sku)', () => {
      const catalog = buildCatalogLookup({
        data: {
          items: [
            { id: 'p-1', sku: 'SKU-TEC', descripcion: 'Teclado RGB', categoria: 'Periféricos' },
          ],
        },
        meta: { statusCode: 200 },
      });

      const { products } = adaptStorefrontFromBackend(
        {
          data: {
            tienda: { id: 't-1' },
            ofertas: [
              {
                id: 'of-1',
                item_id: 'p-1',
                producto_nombre: 'Teclado',
                precio_venta: '100.00',
              },
              {
                id: 'of-2',
                sku: 'SKU-TEC',
                producto_nombre: 'Teclado 2',
                precio_venta: '120.00',
              },
              {
                id: 'of-3',
                producto_nombre: 'Sin catálogo',
                precio_venta: '10.00',
                sku: 'SKU-X',
              },
            ],
          },
          meta: { statusCode: 200 },
        },
        {
          data: {
            items: [
              { id: 'p-1', sku: 'SKU-TEC', descripcion: 'Teclado RGB', categoria: 'Periféricos' },
            ],
          },
          meta: { statusCode: 200 },
        },
      );

      expect(catalog.get('p-1')?.category).toBe('Periféricos');
      expect(products[0]).toMatchObject({ description: 'Teclado RGB', category: 'Periféricos' });
      expect(products[1]).toMatchObject({ description: 'Teclado RGB', category: 'Periféricos' });
      expect(products[2]).toMatchObject({ description: 'SKU SKU-X', category: 'General' });
    });

    it('debe desenvolver { data } y usar atributos públicos de la oferta', () => {
      const { store, products } = adaptStorefrontFromBackend({
        data: {
          tienda: { id: 't-1', nombre: 'Mi Tienda' },
          ofertas: [
            {
              id: 'of-1',
              item_id: 'p-1',
              producto_nombre: 'Teclado',
              precio_venta: '1380.00',
              stock: 4,
              sku: 'SKU-1',
              atributos: { descripcion: 'Teclado mecánico', categoria: 'Periféricos' },
              imagen_url: '/api/v2/storage/public/objetos/teclado.png',
            },
          ],
        },
        meta: { statusCode: 200 },
      });

      expect(store?.name).toBe('Mi Tienda');
      expect(products[0]).toMatchObject({
        id: 'of-1',
        itemId: 'p-1',
        description: 'Teclado mecánico',
        category: 'Periféricos',
        imageUrl: '/api/v2/storage/public/objetos/teclado.png',
      });
    });
  });
});
