/**
 * Fixture de contrato versionado (R-C-8): respuesta realista del API del backend
 * (envelope `{ data, meta }`, `snake_case`, tipos string numéricos).
 * No se actualiza contra el backend en vivo: si cambia el shape, este fixture
 * y `product.contract.spec.ts` cambian en el mismo PR.
 */
export const PRODUCT_LIST_ENVELOPE_FIXTURE = {
  data: [
    {
      product_id: 101,
      product_name: 'Auriculares Quantum X',
      description: 'Cancelación activa de ruido y 40 h de batería.',
      unit_price: '299.90',
      compare_at_price: '349.90',
      image_url: 'https://cdn.example.com/products/auriculares-x.jpg',
      gallery: [
        'https://cdn.example.com/products/auriculares-x-1.jpg',
        'https://cdn.example.com/products/auriculares-x-2.jpg',
      ],
      category: { id: 7, name: 'Audio' },
      stock_quantity: 12,
      variants: { colors: [{ name: 'Negro', hex: '#000000' }], specs: ['Bluetooth 5.3'] },
    },
    {
      id: 102,
      title: 'Teclado Mecánico Q',
      price: 149.5,
      thumbnail: 'https://cdn.example.com/products/teclado-q.jpg',
      category_name: 'Periféricos',
      inventory: 0,
      in_stock: false,
    },
  ],
  meta: { total: 2, page: 1, limit: 12, totalPages: 1 },
} as const;

export const PRODUCT_SINGLE_ENVELOPE_FIXTURE = {
  data: {
    id: 'sku-200',
    name: 'Monitor UltraWide 34',
    description: '34" 144 Hz con HDR.',
    price: 899,
    image: 'https://cdn.example.com/products/monitor-uw.jpg',
    category: 'Monitores',
    stock: 5,
  },
} as const;

/**
 * `TiendaPublicaResponseDto` real (`GET /tiendas/:id`): envelope `{ data, meta }`,
 * tienda pública y ofertas con `item_id`, `atributos` e `imagen_url`.
 */
export const TIENDA_PUBLICA_FIXTURE = {
  data: {
    tienda: {
      id: 'dc81527d-78ae-4bbc-bf69-0d884186a29a',
      nombre: 'Tienda Ofertas',
      slug: 'tienda-ofertas',
      descripcion: 'Productos de la empresa',
      logo_objeto_id: null,
      logo_url: null,
      background_objeto_id: null,
      background_media_type: null,
      background_poster_objeto_id: null,
      background_alt: '',
      background_overlay: 35,
      background_position: 'center',
      background_activo: false,
      background_url: null,
      background_poster_url: null,
      background_movil_objeto_id: null,
      background_movil_media_type: null,
      background_movil_poster_objeto_id: null,
      background_movil_alt: '',
      background_movil_activo: false,
      plantilla: 'clasica',
      tema: {},
      hero_titulo: '',
      hero_subtitulo: '',
      hero_cta_texto: '',
      hero_cta_url: '',
      seo_titulo: '',
      seo_descripcion: '',
      seo_imagen_objeto_id: null,
      seo_imagen_url: null,
      secciones: [],
      sobre_nosotros: '',
      politicas: {},
      redes: [],
      anuncio_texto: '',
      anuncio_enlace: '',
      anuncio_activo: false,
      contenido_actualizado_en: null,
      creado_en: '2026-10-21T21:20:00.000Z',
      actualizado_en: '2026-10-21T21:20:00.000Z',
    },
    ofertas: [
      {
        id: 'be644b6e-ef1d-49d2-a79c-4077c2d77a07',
        item_type: 'producto',
        item_id: 'c13a201e-060e-4f05-87ae-2e24871b95b2',
        sku: 'SKU-OF-1',
        producto_nombre: 'Producto Oferta',
        atributos: {
          descripcion: 'Teclado mecánico',
          categoria: 'Periféricos',
        },
        imagen_objeto_id: null,
        imagen_url: null,
        precio_venta: '125.00',
        moneda: 'NIO',
        stock: 10,
        estado: 'activa',
        creado_en: '2026-10-21T21:20:00.000Z',
      },
    ],
  },
  meta: { statusCode: 200 },
} as const;
