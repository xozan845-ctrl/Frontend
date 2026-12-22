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
      correo_contacto: 'hola@tienda-ofertas.test',
      telefono: '+505 8888 1234',
      direccion: 'Calle Principal #10',
      ciudad: 'Managua',
      departamento: 'Managua',
      pais: 'Nicaragua',
      logo_objeto_id: 'logo-uuid',
      logo_url: '/api/v2/storage/public/objetos/logo-uuid',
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
      plantilla: 'boutique',
      tema: {
        color_primario: '#111827',
        color_secundario: '#F59E0B',
        color_acento: '#0EA5E9',
        color_fondo: '#FFF7ED',
        color_texto: '#1F2937',
        fuente: 'poppins',
        radio_bordes: 16,
        modo: 'oscuro',
      },
      origen_personalizacion: { plantilla: 'tienda', tema: 'empresa' },
      hero_titulo: 'Moda que se siente',
      hero_subtitulo: 'Nueva colección 2026',
      hero_cta_texto: 'Ver catálogo',
      hero_cta_url: '/tienda/tienda-ofertas/shop',
      seo_titulo: 'Tienda Ofertas — Moda',
      seo_descripcion: 'Ropa y accesorios en Nicaragua.',
      seo_imagen_objeto_id: 'seo-uuid',
      seo_imagen_url: '/api/v2/storage/public/objetos/seo-uuid',
      secciones: [
        { tipo: 'destacados', visible: true, orden: 2 },
        { tipo: 'hero', visible: true, orden: 0 },
        { tipo: 'ofertas', visible: false, orden: 1 },
      ],
      sobre_nosotros: 'Somos una tienda familiar.',
      politicas: {
        envio: 'Entrega en 24–48 h',
        devolucion: '30 días',
        privacidad: 'No compartimos tus datos',
      },
      redes: [
        { red: 'instagram', url: 'https://instagram.com/tienda-ofertas' },
        { red: 'whatsapp', url: 'https://wa.me/50588888888' },
      ],
      anuncio_texto: 'Envío gratis este mes',
      anuncio_enlace: '/tienda/tienda-ofertas/shop',
      anuncio_activo: true,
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
