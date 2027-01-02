import { type Page } from '@playwright/test';
import { localDateKey } from './test-timezone';

const PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

/**
 * Fixtures del backend Core Engine para la suite E2E (`R-E-12`, suite
 * hermética): `page.route` intercepta `/api/v2/**` y responde con datos
 * controlados. En el entorno `e2e` la app corre con `apiUrl: '/api/v2'`
 * (mismo origen), así que ningún test toca un backend real.
 */

/** IVA del POS del vendedor (espeja `VENDOR_TAX_RATE`). */
const IVA = 0.15;

const redondear2 = (value: number): number => Math.round(value * 100) / 100;

interface ProductoFixture {
  id: string;
  sku: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  precio: number;
  stock: number;
}

/** Ofertas del storefront: 3 `Electronics`, 1 `Accessories` y 2 `Fitness` (R-E-1). */
const PRODUCTOS: readonly ProductoFixture[] = [
  {
    id: 'p-1',
    sku: 'SKU-AUD-01',
    nombre: 'Ultra-Comfort Wireless Headphones',
    descripcion: 'Audífonos con cancelación activa de ruido y 40 horas de batería.',
    categoria: 'Electronics',
    precio: 199.99,
    stock: 15,
  },
  {
    id: 'p-2',
    sku: 'SKU-ACC-02',
    nombre: 'Minimalist Leather Chronograph',
    descripcion: 'Reloj de cuero italiano con cristal de zafiro.',
    categoria: 'Accessories',
    precio: 149.5,
    stock: 8,
  },
  {
    id: 'p-3',
    sku: 'SKU-TEC-03',
    nombre: 'Ergonomic Mechanical Keyboard',
    descripcion: 'Teclado mecánico hot-swappable con retroiluminación RGB por tecla.',
    categoria: 'Electronics',
    precio: 129.99,
    stock: 20,
  },
  {
    id: 'p-4',
    sku: 'SKU-YOG-04',
    nombre: 'Eco-Friendly Premium Yoga Mat',
    descripcion: 'Tapete biodegradable con agarre antideslizante.',
    categoria: 'Fitness',
    precio: 79,
    stock: 25,
  },
  {
    id: 'p-5',
    sku: 'SKU-BOT-05',
    nombre: 'Stainless Steel Insulated Bottle',
    descripcion: 'Botella térmica de acero inoxidable de doble pared.',
    categoria: 'Fitness',
    precio: 34.99,
    stock: 50,
  },
  {
    id: 'p-6',
    sku: 'SKU-HUB-06',
    nombre: 'Smart Home Hub & Speaker',
    descripcion: 'Central domótica con altavoz de alta fidelidad.',
    categoria: 'Electronics',
    precio: 89.99,
    stock: 12,
  },
];

interface ProductoVendedorFixture {
  id: string;
  nombre: string;
  sku: string;
  categoria: string;
  precio: number;
  disponible: boolean;
}

/** Catálogo del POS; el sexto producto está agotado (botón deshabilitado, R-E-18). */
const PRODUCTOS_VENDEDOR: readonly ProductoVendedorFixture[] = [
  {
    id: 'vp-1',
    nombre: 'KPBM Shampoo Keratina',
    sku: 'KPBM-001',
    categoria: 'Cuidado capilar',
    precio: 180,
    disponible: true,
  },
  {
    id: 'vp-2',
    nombre: 'Salon Plus Mascarilla',
    sku: 'SP-002',
    categoria: 'Cuidado capilar',
    precio: 220,
    disponible: true,
  },
  {
    id: 'vp-3',
    nombre: 'Camelia Oil Tratamiento',
    sku: 'CAM-003',
    categoria: 'Tratamientos',
    precio: 195,
    disponible: true,
  },
  {
    id: 'vp-4',
    nombre: 'Kolescrem Crema Profesional',
    sku: 'KOL-004',
    categoria: 'Cremas',
    precio: 150,
    disponible: true,
  },
  {
    id: 'vp-5',
    nombre: 'Tinte Profesional 6.1',
    sku: 'TIN-005',
    categoria: 'Tintes',
    precio: 120,
    disponible: true,
  },
  {
    id: 'vp-6',
    nombre: 'KPBM Acondicionador',
    sku: 'KPBM-006',
    categoria: 'Cuidado capilar',
    precio: 180,
    disponible: false,
  },
];

interface OfertaVendedorFixture {
  id: string;
  tienda_id: string;
  producto_id: string;
  sku: string;
  producto_nombre: string;
  precio_base: number;
  precio_venta: number;
  participacion_empresa_porcentaje: number | null;
  stock: number;
  estado: string;
  creado_en: string;
}

/** Ofertas del panel de productos (R-E-23): dos activas para operar el POS. */
const OFERTAS_VENDEDOR: readonly OfertaVendedorFixture[] = [
  {
    id: 'of-1',
    tienda_id: 'tienda-demo',
    producto_id: 'vp-1',
    sku: 'KPBM-001',
    producto_nombre: 'KPBM Shampoo Keratina',
    precio_base: 180,
    precio_venta: 207,
    participacion_empresa_porcentaje: null,
    stock: 12,
    estado: 'activa',
    creado_en: '2026-10-21T10:00:00.000Z',
  },
  {
    id: 'of-2',
    tienda_id: 'tienda-demo',
    producto_id: 'vp-2',
    sku: 'SP-002',
    producto_nombre: 'Salon Plus Mascarilla',
    precio_base: 220,
    precio_venta: 264,
    participacion_empresa_porcentaje: null,
    stock: 5,
    estado: 'activa',
    creado_en: '2026-10-20T10:00:00.000Z',
  },
];

interface ClienteFixture {
  id: string;
  codigo: string;
  nombre: string;
  telefono: string;
  email: string;
}

const CLIENTES: readonly ClienteFixture[] = [
  {
    id: 'vc-1',
    codigo: 'CL-00125',
    nombre: 'Carla López',
    telefono: '+505 8765 4321',
    email: 'carla.lopez@correo.com',
  },
  {
    id: 'vc-2',
    codigo: 'CL-00124',
    nombre: 'Distribuidora Kemuel',
    telefono: '+505 2222 3333',
    email: 'ventas@kemuel.com',
  },
  {
    id: 'vc-3',
    codigo: 'CL-00123',
    nombre: 'Estética Bella',
    telefono: '+505 8888 1212',
    email: 'hola@esteticabella.com',
  },
];

interface ItemFixture {
  producto_id: string;
  nombre: string;
  sku: string;
  precio: number;
  cantidad: number;
}

interface PedidoFixture {
  id: string;
  cliente: { id: string; nombre: string } | null;
  cliente_nombre: string;
  fecha: string;
  estado: 'pendiente' | 'en_proceso' | 'completado' | 'cancelado';
  total: number;
  items: ItemFixture[];
  observaciones: string;
}

/** Fecha ISO 8601 UTC de `daysAgo` a la hora local indicada. */
function fecha(now: Date, daysAgo: number, hours: number, minutes: number): string {
  const date = new Date(now);
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

function productoVendedor(productoId: string): ProductoVendedorFixture {
  const producto = PRODUCTOS_VENDEDOR.find((candidate) => candidate.id === productoId);
  if (!producto) throw new Error(`Producto sin fixture E2E: ${productoId}`);
  return producto;
}

function item(productoId: string, cantidad: number): ItemFixture {
  const producto = productoVendedor(productoId);
  return {
    producto_id: producto.id,
    nombre: producto.nombre,
    sku: producto.sku,
    precio: producto.precio,
    cantidad,
  };
}

/**
 * Pedidos demo con fechas relativas a hoy para que "recientes" tenga datos en
 * cualquier fecha de ejecución. Los cuatro estados del dominio representados.
 */
function pedidosIniciales(now: Date): PedidoFixture[] {
  return [
    {
      id: 'PED-000125',
      cliente: { id: 'vc-1', nombre: 'Carla López' },
      cliente_nombre: 'Carla López',
      fecha: fecha(now, 0, 10, 32),
      estado: 'en_proceso',
      total: 1339.75,
      items: [item('vp-1', 2), item('vp-2', 1), item('vp-3', 3)],
      observaciones: '',
    },
    {
      id: 'PED-000124',
      cliente: { id: 'vc-2', nombre: 'Distribuidora Kemuel' },
      cliente_nombre: 'Distribuidora Kemuel',
      fecha: fecha(now, 1, 16, 5),
      estado: 'completado',
      total: 2415,
      items: [item('vp-5', 10), item('vp-4', 6)],
      observaciones: 'Facturar a 30 días.',
    },
    {
      id: 'PED-000123',
      cliente: { id: 'vc-3', nombre: 'Estética Bella' },
      cliente_nombre: 'Estética Bella',
      fecha: fecha(now, 2, 9, 45),
      estado: 'pendiente',
      total: 920,
      items: [item('vp-2', 2), item('vp-5', 3)],
      observaciones: '',
    },
    {
      id: 'PED-000122',
      cliente: null,
      cliente_nombre: 'Cliente ocasional',
      fecha: fecha(now, 3, 12, 15),
      estado: 'cancelado',
      total: 690,
      items: [item('vp-4', 4)],
      observaciones: 'El cliente no confirmó.',
    },
  ];
}

/** Cuerpo del `POST /vendedores/pedidos` (tolera campos ausentes). */
interface PedidoCreadoPayload {
  cliente_id?: string | null;
  descuento?: number;
  observaciones?: string;
  items?: { producto_id?: string; cantidad?: number }[];
}

/** Pedido nuevo coherente con la cartera y el catálogo de fixtures (R-E-18). */
function crearPedido(payload: PedidoCreadoPayload | null, pedidos: PedidoFixture[]): PedidoFixture {
  const cliente = CLIENTES.find((candidate) => candidate.id === payload?.cliente_id) ?? null;
  const items = (payload?.items ?? []).map((linea) => {
    const producto = PRODUCTOS_VENDEDOR.find(
      (candidate) => candidate.id === String(linea.producto_id ?? ''),
    );
    return {
      producto_id: String(linea.producto_id ?? ''),
      nombre: producto?.nombre ?? 'Producto',
      sku: producto?.sku ?? '',
      precio: producto?.precio ?? 0,
      cantidad: Math.max(1, Math.round(Number(linea.cantidad) || 1)),
    };
  });

  const subtotal = items.reduce((sum, linea) => sum + linea.precio * linea.cantidad, 0);
  const descuento = Math.min(100, Math.max(0, Number(payload?.descuento) || 0));
  const total = redondear2(subtotal * (1 - descuento / 100) * (1 + IVA));

  const maximo = pedidos.reduce((acc, pedido) => {
    const numero = Number(pedido.id.replace(/\D/g, ''));
    return Number.isFinite(numero) ? Math.max(acc, numero) : acc;
  }, 0);

  return {
    id: `PED-${String(maximo + 1).padStart(6, '0')}`,
    cliente: cliente ? { id: cliente.id, nombre: cliente.nombre } : null,
    cliente_nombre: cliente?.nombre ?? 'Cliente ocasional',
    fecha: new Date().toISOString(),
    estado: 'pendiente',
    total,
    items,
    observaciones: typeof payload?.observaciones === 'string' ? payload.observaciones : '',
  };
}

export function storefrontDe(storeId: string): unknown {
  return {
    tienda: {
      id: storeId,
      vendedor_id: 'vendedor-demo',
      nombre: 'Tienda Demo',
      slug: 'tienda-demo',
      descripcion: 'Storefront de demostración para pruebas E2E.',
      correo_contacto: 'contacto@tienda-demo.test',
      telefono: '+505 8888 0000',
      direccion: 'Calle 1 #100',
      ciudad: 'Managua',
      departamento: 'Managua',
      pais: 'Nicaragua',
      latitud: 12.1364,
      longitud: -86.2514,
      logo_objeto_id: null,
      logo_url: null,
      background_objeto_id: null,
      background_media_type: null,
      background_alt: '',
      background_overlay: 35,
      background_position: 'center',
      background_activo: false,
      background_url: null,
      background_poster_objeto_id: null,
      background_poster_url: null,
      background_movil_objeto_id: null,
      background_movil_media_type: null,
      background_movil_alt: '',
      background_movil_activo: false,
      plantilla: 'clasica',
      tema: {
        color_primario: '#101114',
        color_secundario: '#56606F',
        color_acento: '#0055FF',
        color_fondo: '#FFFFFF',
        color_texto: '#101114',
        fuente: 'system',
        radio_bordes: 12,
        modo: 'claro',
      },
      origen_personalizacion: { plantilla: 'defecto', tema: 'defecto' },
      hero_titulo: 'Tienda Demo',
      hero_subtitulo: 'Storefront de demostración para pruebas E2E.',
      hero_cta_texto: 'Explorar tienda',
      hero_cta_url: `/tienda/${storeId}/shop`,
      seo_titulo: '',
      seo_descripcion: '',
      seo_imagen_objeto_id: null,
      seo_imagen_url: null,
      secciones: [],
      sobre_nosotros: 'Somos una tienda de demostración.',
      politicas: { envio: 'Envío en 24 h', devolucion: '30 días', privacidad: 'Datos protegidos' },
      redes: [{ red: 'instagram', url: 'https://instagram.com/tienda-demo' }],
      anuncio_texto: 'Envío gratis este mes',
      anuncio_enlace: `/tienda/${storeId}/shop`,
      anuncio_activo: true,
      creado_en: '2026-10-21T21:20:00.000Z',
      actualizado_en: '2026-10-21T21:20:00.000Z',
    },
    ofertas: PRODUCTOS.map((producto) => ({
      id: `of-${producto.id.replace('p-', '')}`,
      item_id: producto.id,
      producto_id: producto.id,
      producto_nombre: producto.nombre,
      atributos: {
        descripcion: producto.descripcion,
        categoria: producto.categoria,
      },
      precio_venta: producto.precio.toFixed(2),
      stock: producto.stock,
      sku: producto.sku,
    })),
  };
}

interface CatalogoProductoFixture {
  id: string;
  empresa_id: string;
  sku: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  precio_base: number;
  stock: number;
  estado: string;
  estado_operativo: string;
  costo: string;
  marca: string;
  codigo_barras: string;
  unidad: string;
  permite_fracciones: boolean;
  unidad_compra: string;
  contenido_cantidad: number;
  contenido_unidad: string;
  tipo_precio: string;
  tipo_costo: string;
  stock_minimo: number;
  stock_maximo: number | null;
  garantia_meses: number | null;
  es_materia_prima: boolean;
  ubicacion: string;
  creado_en: string;
  actualizado_en: string;
}

interface ServicioFixture {
  id: string;
  empresa_id: string;
  codigo: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  marca: string;
  codigo_barras: string;
  precio: string;
  costo: string;
  unidad: string;
  duracion_minutos: number;
  estado: string;
  creado_en: string;
  actualizado_en: string;
}

const CATALOGO_INICIAL: readonly CatalogoProductoFixture[] = PRODUCTOS.map((producto) => ({
  id: producto.id,
  empresa_id: 'empresa-demo',
  sku: producto.sku,
  nombre: producto.nombre,
  descripcion: producto.descripcion,
  categoria: producto.categoria,
  precio_base: producto.precio,
  stock: producto.stock,
  estado: producto.stock > 0 ? 'disponible' : 'agotado',
  estado_operativo: 'activo',
  costo: (producto.precio * 0.6).toFixed(2),
  marca: 'Marca Demo',
  codigo_barras: '',
  unidad: 'Unidad (u)',
  permite_fracciones: false,
  unidad_compra: 'Igual que la de venta',
  contenido_cantidad: 0,
  contenido_unidad: 'Sin contenido',
  tipo_precio: 'fijo',
  tipo_costo: 'fijo',
  stock_minimo: 2,
  stock_maximo: null,
  garantia_meses: null,
  es_materia_prima: false,
  ubicacion: '',
  creado_en: '2026-10-21T10:00:00.000Z',
  actualizado_en: '2026-10-21T10:00:00.000Z',
}));

/** Minúsculas sin acentos para que la búsqueda de cartera sea tolerante. */
function sinAcentos(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

function filtrarClientes(query: string): ClienteFixture[] {
  const needle = sinAcentos(query);
  return CLIENTES.filter(
    (cliente) =>
      !needle ||
      [cliente.nombre, cliente.codigo, cliente.telefono, cliente.email].some((field) =>
        sinAcentos(field).includes(needle),
      ),
  );
}

/**
 * Instala la intercepción del API en la página: se registra antes de navegar
 * (fixture `auto` de cada suite) y responde todo `/api/v2/**` con los datos
 * controlados de este módulo.
 */
export async function mockApi(page: Page, options: { stubImages?: boolean } = {}): Promise<void> {
  const pedidos = pedidosIniciales(new Date());
  const ofertas = OFERTAS_VENDEDOR.map((oferta) => ({ ...oferta }));
  const catalogo = CATALOGO_INICIAL.map((producto) => ({ ...producto }));
  const servicios: ServicioFixture[] = [];
  const catalogSettings = {
    empresa_id: 'empresa-demo',
    metodo_costeo: 'promedio',
    permitir_stock_negativo: false,
    alerta_stock_bajo: true,
    actualizar_costo_en_compra: true,
    unidad_defecto: 'Unidad (u)',
    actualizado_en: '2026-10-27T00:00:00.000Z',
  };
  const combos: Array<Record<string, unknown>> = [];
  const promotions: Array<Record<string, unknown>> = [];
  const movements: Array<Record<string, unknown>> = [];
  const priceLists: Array<Record<string, unknown>> = [
    {
      id: 'pl-1',
      empresa_id: 'empresa-demo',
      codigo: 'mayorista',
      nombre: 'Mayorista',
      descripcion: 'Precio por volumen',
      moneda: 'NIO',
      segmento_codigo: 'mayorista',
      predeterminada: true,
      activo: true,
      creado_en: '2026-10-21T10:00:00.000Z',
      actualizado_en: '2026-10-21T10:00:00.000Z',
    },
  ];
  const priceItems: Array<Record<string, unknown>> = [
    {
      id: 'pi-1',
      empresa_id: 'empresa-demo',
      lista_id: 'pl-1',
      item_id: 'p-1',
      desde_cantidad: 1,
      hasta_cantidad: null,
      precio_cents: 19999,
      creado_en: '2026-10-21T10:00:00.000Z',
      actualizado_en: '2026-10-21T10:00:00.000Z',
    },
  ];
  const tariffs: Array<Record<string, unknown>> = [
    {
      id: 't-1',
      empresa_id: 'empresa-demo',
      item_id: 'p-1',
      desde: '2026-12-20',
      hasta: '2026-12-31',
      precio_cents: 25000,
      creado_en: '2026-10-21T10:00:00.000Z',
      actualizado_en: '2026-10-21T10:00:00.000Z',
    },
  ];
  const scales: Array<Record<string, unknown>> = [
    {
      id: 's-1',
      empresa_id: 'empresa-demo',
      item_id: 'p-1',
      desde_cantidad: 10,
      hasta_cantidad: 20,
      precio_cents: 150000,
      creado_en: '2026-10-21T10:00:00.000Z',
      actualizado_en: '2026-10-21T10:00:00.000Z',
    },
  ];
  const coupons: Array<Record<string, unknown>> = [
    {
      id: 'co-1',
      empresa_id: 'empresa-demo',
      codigo: 'VERANO-25',
      nombre: 'Verano',
      tipo: 'porcentaje',
      valor: 10,
      minimo_compra_cents: 50000,
      maximo_descuento_cents: null,
      usos_maximos: 100,
      usos_actuales: 3,
      fecha_desde: '2026-12-01',
      fecha_hasta: '2026-12-31',
      activo: true,
      creado_en: '2026-10-21T10:00:00.000Z',
      actualizado_en: '2026-10-21T10:00:00.000Z',
    },
  ];
  const attributeSchemas: Array<Record<string, unknown>> = [
    {
      id: 'as-1',
      empresa_id: 'empresa-demo',
      tipo: 'producto',
      categoria: 'Electronics',
      version: 1,
      activo: true,
      esquema: {
        type: 'object',
        properties: {
          color: { type: 'string', title: 'Color' },
          garantia: { type: 'number', title: 'Garantía (meses)' },
        },
        required: ['color'],
      },
    },
  ];
  const serials: Array<Record<string, unknown>> = [
    {
      id: 'su-1',
      empresa_id: 'empresa-demo',
      item_id: 'p-1',
      ubicacion_id: null,
      serial: 'SN-2026-0001',
      imei: '356789012345678',
      estado: 'disponible',
      metadata: {},
      creado_en: '2026-10-21T10:00:00.000Z',
      actualizado_en: '2026-10-21T10:00:00.000Z',
    },
  ];
  const locations: Array<Record<string, unknown>> = [
    {
      id: 'loc-1',
      empresa_id: 'empresa-demo',
      negocio_id: null,
      codigo: 'BOD-01',
      nombre: 'Bodega central',
      tipo: 'bodega',
      direccion: 'Managua',
      predeterminada: true,
      activo: true,
      creado_en: '2026-10-21T10:00:00.000Z',
      actualizado_en: '2026-10-21T10:00:00.000Z',
    },
    {
      id: 'loc-2',
      empresa_id: 'empresa-demo',
      negocio_id: null,
      codigo: 'SUC-01',
      nombre: 'Sucursal',
      tipo: 'sucursal',
      direccion: 'León',
      predeterminada: false,
      activo: true,
      creado_en: '2026-10-21T10:00:00.000Z',
      actualizado_en: '2026-10-21T10:00:00.000Z',
    },
  ];
  const locationStock: Array<Record<string, unknown>> = [
    {
      ubicacion_id: 'loc-1',
      ubicacion_codigo: 'BOD-01',
      ubicacion_nombre: 'Bodega central',
      item_id: 'p-1',
      sku: 'SKU-AUD-01',
      nombre: 'Ultra-Comfort Wireless Headphones',
      stock: 5,
      stock_total: 15,
    },
    {
      ubicacion_id: 'loc-2',
      ubicacion_codigo: 'SUC-01',
      ubicacion_nombre: 'Sucursal',
      item_id: 'p-1',
      sku: 'SKU-AUD-01',
      nombre: 'Ultra-Comfort Wireless Headphones',
      stock: 10,
      stock_total: 15,
    },
  ];
  const suppliers: Array<Record<string, unknown>> = [];
  const clients: Array<Record<string, unknown>> = [];
  const taxJurisdictions: Array<Record<string, unknown>> = [
    {
      codigo_pais: 'NI',
      nombre: 'Nicaragua',
      pais_iso: 'NI',
      subdivision: '',
      moneda: 'C$',
      moneda_iso: 'NIO',
      locale: 'es-NI',
      zona_horaria: 'America/Managua',
      tasa_iva: 15,
      tasa_ir: 30,
      periodicidad_declaracion: 'mensual',
      activa: true,
    },
  ];
  const taxRates: Array<Record<string, unknown>> = [
    { codigo: 'IVA15', nombre: 'IVA 15%', tasa: 15, exenta: false, activa: true },
  ];
  const accountingAccounts: Array<Record<string, unknown>> = [
    {
      codigo: '1101',
      nombre: 'Caja',
      tipo: 'ACTIVO',
      naturaleza: 'DEUDORA',
      nivel: 3,
      estado: 'activa',
    },
    {
      codigo: '3101',
      nombre: 'Capital',
      tipo: 'CAPITAL',
      naturaleza: 'ACREEDORA',
      nivel: 3,
      estado: 'activa',
    },
  ];
  const accountingJournals: Array<Record<string, unknown>> = [
    {
      id: 'j-1',
      fecha: '2026-12-09',
      concepto: 'Aporte de capital',
      tipo: 'MANUAL',
      moneda: 'NIO',
      estado: 'registrado',
      creado_por: 'u-1',
      creado_en: '2026-12-09T12:00:00.000Z',
      debe_cents: 100000,
      haber_cents: 100000,
      detalles: [
        { cuenta_codigo: '1101', debe_cents: 100000, haber_cents: 0 },
        { cuenta_codigo: '3101', debe_cents: 0, haber_cents: 100000 },
      ],
    },
  ];
  const taxDeclarations: Array<Record<string, unknown>> = [
    {
      id: 'decl-1',
      jurisdiccion: 'NI',
      tipo: 'iva',
      periodo_inicio: '2026-11-01',
      periodo_fin: '2026-11-30',
      base_gravada_cents: 100000,
      iva_debitado_cents: 15000,
      iva_credito_cents: 5000,
      iva_a_pagar_cents: 10000,
      ir_a_pagar_cents: 2000,
      cuota_cents: 12000,
      estado: 'generada',
      generada_en: '2026-12-01T00:00:00.000Z',
      presentada_en: '',
    },
  ];
  const billingInvoices: Array<Record<string, unknown>> = [
    {
      id: 'inv-1',
      serie: 'FAC',
      numero: '000001',
      estado: 'emitida',
      base_gravada_cents: 100000,
      iva_cents: 15000,
      total_cents: 115000,
      emitido_en: '2026-12-09T15:00:00.000Z',
      creado_en: '2026-12-09T15:00:00.000Z',
      parte_id: null,
      datos_cliente: { razon_social: 'María López', ruc: '001-010101-0001A' },
    },
  ];
  const fiscalConfig: Record<string, unknown> = {
    empresa_id: 'empresa-demo',
    negocio_id: null,
    jurisdiccion: 'NI',
    facturacion_electronica: false,
    formato_pdf: false,
    proveedor_electronico: 'simulado',
    ambiente_electronico: 'pruebas',
    certificacion_estado: 'no_aplica',
    emite_comprobante_fiscal: false,
    tasa_iva: 0.15,
    moneda: 'C$',
    moneda_iso: 'NIO',
    locale: 'es-NI',
    zona_horaria: 'America/Managua',
    impuesto_activo: false,
    precios_con_impuesto: true,
    retencion_activa: false,
    tasa_retencion: 0,
  };
  const publicReviews = [
    {
      id: 'rev-1',
      empresa_id: 'empresa-demo',
      item_id: 'p-1',
      comprador_id: 'comprador-demo',
      calificacion: 5,
      titulo: 'Excelente compra',
      comentario: 'Cumplió lo prometido.',
      estado: 'publicada',
      compra_verificada: true,
      order_id: 'orden-demo',
      creado_en: '2026-12-09T15:00:00.000Z',
      actualizado_en: '2026-12-09T15:00:00.000Z',
    },
  ];
  const purchases: Array<Record<string, unknown>> = [];
  const purchaseOrders: Array<Record<string, unknown>> = [];
  const expenses: Array<Record<string, unknown>> = [];
  const bankAccounts: Array<Record<string, unknown>> = [];
  const payables: Array<Record<string, unknown>> = [];
  const cashMovements: Array<Record<string, unknown>> = [];
  const paymentMethods: Array<Record<string, unknown>> = [];
  const cashClosures: Array<Record<string, unknown>> = [];
  const pettyMovements: Array<Record<string, unknown>> = [];
  const cashTransfers: Array<Record<string, unknown>> = [];
  let pettyFund: Record<string, unknown> = {
    amountCents: 0,
    responsible: '',
    updatedAt: new Date().toISOString(),
  };
  let documentSettings: Record<string, unknown> = {
    logoSize: 'mediano',
    headerColor: '#0055FF',
    matchTableColor: true,
    footerMessage: '',
    showRuc: true,
    showAddress: true,
    showPhone: true,
  };

  const totalLineasCompra = (lines: unknown): number => {
    if (!Array.isArray(lines)) return 0;
    return lines.reduce((sum, line) => {
      const costo = Number((line as Record<string, unknown>)?.['unitCostCents'] ?? 0);
      const cantidad = Number((line as Record<string, unknown>)?.['quantity'] ?? 0);
      return sum + Math.round(costo * cantidad);
    }, 0);
  };

  const registrarCompra = (payload: Record<string, unknown> | null): Record<string, unknown> => {
    const lines = Array.isArray(payload?.['lines']) ? (payload?.['lines'] as unknown[]) : [];
    const subtotalCents = totalLineasCompra(lines);
    const ahora = new Date().toISOString();
    const compra = {
      id: `purchase-${Date.now()}`,
      number: String(payload?.['number'] ?? 'C-0001'),
      date: String(payload?.['date'] ?? ahora.slice(0, 10)),
      supplierId: payload?.['supplierId'] ?? null,
      supplierName: String(payload?.['supplierName'] ?? ''),
      paymentMethod: String(payload?.['paymentMethod'] ?? 'efectivo'),
      status: String(payload?.['status'] ?? 'recibida'),
      origin: String(payload?.['origin'] ?? 'productos'),
      costType: String(payload?.['costType'] ?? 'inventario'),
      lines,
      subtotalCents,
      retentionCents: Number(payload?.['retentionCents'] ?? 0),
      totalCents: subtotalCents,
      notes: String(payload?.['notes'] ?? ''),
      userName: String(payload?.['userName'] ?? ''),
      statusLabel: '',
      createdAt: ahora,
      updatedAt: ahora,
    };
    purchases.unshift(compra);
    return compra;
  };

  const fechaVentaDemo = new Date().toISOString();
  const ordenes = [
    {
      id: 'o-100',
      vendedor_id: 'vendedor-demo',
      comprador_id: 'comprador-demo',
      tienda_id: 'tienda-demo',
      estado: 'pagada',
      total_cents: 230000,
      comision_cents: 27600,
      moneda: 'C$',
      items: [
        {
          oferta_id: 'of-1',
          sku: 'SKU-AUD-01',
          producto_nombre: 'Ultra-Comfort Wireless Headphones',
          cantidad: 2,
          precio_unitario_cents: 115000,
          tienda_id: 'tienda-demo',
        },
      ],
      creado_en: fechaVentaDemo,
      actualizado_en: fechaVentaDemo,
    },
  ];
  const companyStores = [
    {
      id: 'tienda-demo',
      empresa_id: 'empresa-demo',
      propietario_usuario_id: 'vendedor-demo',
      vendedor_id: 'vendedor-demo',
      nombre: 'Tienda Demo',
      descripcion: 'Storefront de demostración para pruebas E2E.',
      logo_objeto_id: null,
      logo_url:
        'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgdmlld0JveD0iMCAwIDY0IDY0Ij48cmVjdCB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHJ4PSIxNCIgZmlsbD0iIzI1NjNlYiIvPjx0ZXh0IHg9IjMyIiB5PSI0MyIgZm9udC1mYW1pbHk9IkFyaWFsLHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMzAiIGZvbnQtd2VpZ2h0PSI3MDAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiNmZmZmZmYiPlREPC90ZXh0Pjwvc3ZnPg==',
      creado_en: '2026-10-21T10:00:00.000Z',
    },
    {
      id: 'tienda-norte',
      empresa_id: 'empresa-demo',
      propietario_usuario_id: 'vendedor-2',
      vendedor_id: 'vendedor-2',
      nombre: 'Tienda Norte',
      descripcion: 'Sucursal norte.',
      creado_en: '2026-10-22T10:00:00.000Z',
    },
  ];

  const companySales = {
    empresa_id: 'empresa-demo',
    ventas: [
      {
        order_id: 'o-100',
        venta: '2300.00',
        comision: '276.00',
        monto_empresario: '2024.00',
        estado: 'acreditada',
        fecha: fechaVentaDemo,
      },
    ],
    comisiones_pendientes: '138.00',
    liquidaciones: [],
  };

  const envios = [
    {
      id: 'e-1',
      guia: 'BGH-ABC123-DEF456',
      order_id: 'o-100',
      empresa_id: 'empresa-demo',
      proveedor_tipo: null as 'plataforma' | 'empresa' | null,
      proveedor_tenant_id: null as string | null,
      estado: 'en_preparacion',
      creado_en: '2026-10-22T15:00:00.000Z',
      monto: '2300.00',
    },
    {
      id: 'e-2',
      guia: 'BGH-XYZ789-GHI012',
      order_id: 'o-101',
      empresa_id: 'empresa-demo',
      proveedor_tipo: 'plataforma' as 'plataforma' | 'empresa' | null,
      proveedor_tenant_id: 'tenant-plataforma',
      estado: 'enviada',
      creado_en: '2026-10-22T14:00:00.000Z',
      monto: '1500.00',
    },
  ];

  /** `GET /empresarios/me/envios` responde `EnvioResponseDto`, sin `monto`. */
  const sinMonto = (envio: (typeof envios)[number]) =>
    Object.fromEntries(Object.entries(envio).filter(([key]) => key !== 'monto'));

  const paginarEnvios = (lista: (typeof envios)[number][], url: URL) => {
    const estado = url.searchParams.get('estado');
    const cursor = url.searchParams.get('cursor');
    const limiteRaw = Number(url.searchParams.get('limite') ?? lista.length);
    const limite = Number.isFinite(limiteRaw) && limiteRaw > 0 ? limiteRaw : lista.length;
    let filtrados = estado ? lista.filter((envio) => envio.estado === estado) : [...lista];
    if (cursor) {
      const indice = filtrados.findIndex((envio) => envio.id === cursor);
      filtrados = indice >= 0 ? filtrados.slice(indice + 1) : [];
    }
    return filtrados.slice(0, limite);
  };

  const fieldRutas = [
    {
      id: 'ruta-1',
      tenant_id: 'empresa-demo',
      nombre: 'Ruta Centro',
      descripcion: 'Entregas del casco urbano',
      estado: 'pendiente',
      personal_asignado_ids: ['personal-1'],
      vehiculo_asignado_id: 'vehiculo-1',
      fecha_inicio: '2026-10-24T08:00:00.000Z',
      fecha_fin: null,
      synced: true,
      deleted_at: null,
      creado_en: '2026-10-21T10:00:00.000Z',
      actualizado_en: '2026-10-22T10:00:00.000Z',
      paradas: [
        {
          id: 'parada-1',
          ruta_id: 'ruta-1',
          orden: 1,
          nombre: 'Farmacia Central',
          direccion: 'Calle 1 #100',
          lat: 12.136,
          lng: -86.251,
          completada: false,
          tipo: 'cliente',
          telefono: '+505 8888 1111',
          referencias: 'Frente al parque',
          horario_atencion: '8:00–17:00',
          notas: null,
          pedido_id: null,
          cliente_id: 'cliente-1',
          synced: true,
          deleted_at: null,
          creado_en: '2026-10-21T10:00:00.000Z',
          actualizado_en: '2026-10-22T10:00:00.000Z',
        },
        {
          id: 'parada-2',
          ruta_id: 'ruta-1',
          orden: 2,
          nombre: 'Bodega Norte',
          direccion: 'Carretera Norte km 5',
          lat: null,
          lng: null,
          completada: true,
          tipo: 'logistica',
          telefono: null,
          referencias: null,
          horario_atencion: null,
          notas: 'Recoger devolución',
          pedido_id: null,
          cliente_id: null,
          synced: true,
          deleted_at: null,
          creado_en: '2026-10-21T10:00:00.000Z',
          actualizado_en: '2026-10-22T10:00:00.000Z',
        },
      ],
    },
  ];

  const fieldPersonal = [
    {
      id: 'personal-1',
      tenant_id: 'empresa-demo',
      nombre: 'Ana',
      apellido: 'Pérez',
      cargo: 'conductor',
      estado: 'en_ruta',
      telefono: '+505 7777 2222',
      email: 'ana@tienda.test',
      ruta_asignada_id: 'ruta-1',
      vehiculo_asignado_id: 'vehiculo-1',
      hora_check_in: '2026-10-23T08:00:00.000Z',
      hora_check_out: null,
      ubicacion_lat: 12.136,
      ubicacion_lng: -86.251,
      ubicacion_precision: 8,
      ubicacion_ts: '2026-10-23T10:30:00.000Z',
      synced: true,
      deleted_at: null,
      created_at: '2026-10-21T10:00:00.000Z',
      updated_at: '2026-10-23T10:30:00.000Z',
    },
    {
      id: 'personal-2',
      tenant_id: 'empresa-demo',
      nombre: 'Luis',
      apellido: 'Méndez',
      cargo: 'auxiliar',
      estado: 'descansando',
      telefono: null,
      email: null,
      ruta_asignada_id: null,
      vehiculo_asignado_id: null,
      hora_check_in: null,
      hora_check_out: null,
      ubicacion_lat: null,
      ubicacion_lng: null,
      ubicacion_precision: null,
      ubicacion_ts: null,
      synced: true,
      deleted_at: null,
      created_at: '2026-10-20T10:00:00.000Z',
      updated_at: '2026-10-22T10:00:00.000Z',
    },
  ];

  const storageBucket = {
    tenant_id: 'empresa-demo',
    bucket: 't-empresa-demo',
    cuota_bytes: 5368709120,
    usado_bytes: 1610612736,
    disponible_bytes: 3758096384,
    objetos: 2,
    estado: 'activo',
    creado_en: '2026-10-21T10:00:00.000Z',
    actualizado_en: '2026-10-23T10:00:00.000Z',
  };

  const storageObjects = [
    {
      id: 'objeto-1',
      tenant_id: 'empresa-demo',
      bucket: 't-empresa-demo',
      objeto: 'productos/objeto-1/foto.png',
      nombre: 'foto.png',
      content_type: 'image/png',
      carpeta: 'productos',
      descripcion: 'Foto del producto',
      etiquetas: { fuente: 'catalogo' },
      tamano_bytes: 204800,
      etag: 'etag-1',
      estado: 'activo',
      subido_por: 'user-1',
      creado_en: '2026-10-22T10:00:00.000Z',
      confirmado_en: '2026-10-22T10:01:00.000Z',
      eliminado_en: null,
    },
    {
      id: 'objeto-2',
      tenant_id: 'empresa-demo',
      bucket: 't-empresa-demo',
      objeto: 'documentos/objeto-2/factura.pdf',
      nombre: 'factura.pdf',
      content_type: 'application/pdf',
      carpeta: 'documentos',
      descripcion: '',
      etiquetas: {},
      tamano_bytes: 1024,
      etag: null,
      estado: 'activo',
      subido_por: null,
      creado_en: '2026-10-21T10:00:00.000Z',
      confirmado_en: '2026-10-21T10:01:00.000Z',
      eliminado_en: null,
    },
  ];

  const syncStorageBucket = () => {
    storageBucket.objetos = storageObjects.length;
    storageBucket.usado_bytes = storageObjects.reduce(
      (sum, object) => sum + object.tamano_bytes,
      0,
    );
    storageBucket.disponible_bytes = Math.max(
      0,
      storageBucket.cuota_bytes - storageBucket.usado_bytes,
    );
  };

  const fieldPedidos = [
    {
      id: 'pedido-1',
      tenant_id: 'empresa-demo',
      cliente: 'Farmacia Central',
      direccion_entrega: 'Calle 1 #100',
      lat: 12.136,
      lng: -86.251,
      estado: 'en_camino',
      ruta_id: 'ruta-1',
      notas: 'Entregar antes de mediodía',
      synced: true,
      deleted_at: null,
      created_at: '2026-10-23T09:00:00.000Z',
      updated_at: '2026-10-23T10:00:00.000Z',
    },
    {
      id: 'pedido-2',
      tenant_id: 'empresa-demo',
      cliente: 'Bodega Norte',
      direccion_entrega: 'Carretera Norte km 5',
      lat: null,
      lng: null,
      estado: 'pendiente',
      ruta_id: null,
      notas: null,
      synced: true,
      deleted_at: null,
      created_at: '2026-10-23T08:00:00.000Z',
      updated_at: '2026-10-23T08:00:00.000Z',
    },
  ];

  const fieldClientes = [
    {
      id: 'cliente-1',
      tenant_id: 'empresa-demo',
      nombre_completo: 'Farmacia Central',
      tipo_cliente: 'mayorista',
      email: 'contacto@farmacia.test',
      telefono: '+505 8888 1111',
      direccion_principal: 'Calle 1 #100',
      lat: 12.136,
      lng: -86.251,
      synced: true,
      deleted_at: null,
      created_at: '2026-10-21T10:00:00.000Z',
      updated_at: '2026-10-22T10:00:00.000Z',
    },
    {
      id: 'cliente-2',
      tenant_id: 'empresa-demo',
      nombre_completo: 'Bodega Norte',
      tipo_cliente: 'particular',
      email: null,
      telefono: '+505 7777 2222',
      direccion_principal: 'Carretera Norte km 5',
      lat: null,
      lng: null,
      synced: true,
      deleted_at: null,
      created_at: '2026-10-20T10:00:00.000Z',
      updated_at: '2026-10-22T10:00:00.000Z',
    },
  ];

  const fieldIncidencias = [
    {
      id: 'incidencia-1',
      tenant_id: 'empresa-demo',
      tipo: 'mecanica',
      estado: 'abierta',
      descripcion: 'Llanta pinchada en la ruta centro.',
      personal_id: 'personal-1',
      vehiculo_id: 'vehiculo-1',
      ruta_id: 'ruta-1',
      resolucion: null,
      synced: true,
      deleted_at: null,
      created_at: '2026-10-23T09:00:00.000Z',
      updated_at: '2026-10-23T09:00:00.000Z',
    },
    {
      id: 'incidencia-2',
      tenant_id: 'empresa-demo',
      tipo: 'clima',
      estado: 'resuelta',
      descripcion: 'Lluvia fuerte en la zona norte.',
      personal_id: null,
      vehiculo_id: null,
      ruta_id: null,
      resolucion: 'Se reprogramó la entrega.',
      synced: true,
      deleted_at: null,
      created_at: '2026-10-22T15:00:00.000Z',
      updated_at: '2026-10-22T16:00:00.000Z',
    },
  ];

  const fieldZonas = [
    {
      id: 'zona-1',
      empresa_id: 'empresa-demo',
      negocio_id: null as string | null,
      nombre: 'Centro histórico',
      codigo: 'centro-1',
      color: '#2563eb' as string | null,
      activo: true,
      creado_en: '2026-10-21T10:00:00.000Z',
      actualizado_en: '2026-10-22T10:00:00.000Z',
    },
    {
      id: 'zona-2',
      empresa_id: 'empresa-demo',
      negocio_id: 'negocio-1' as string | null,
      nombre: 'Zona Norte',
      codigo: 'norte',
      color: '#16a34a' as string | null,
      activo: false,
      creado_en: '2026-10-20T10:00:00.000Z',
      actualizado_en: '2026-10-22T11:00:00.000Z',
    },
  ];

  const configuracionLogistica = {
    empresa_id: 'empresa-demo',
    nombre_operacion: 'Operación Centro',
    telefono_contacto: '+505 8888 0000',
    correo_contacto: 'ops@empresa.test',
    hora_corte: '17:00',
    permitir_contraentrega: false,
    notificar_incidencias: true,
    configurada: true,
    actualizado_en: '2026-10-22T10:00:00.000Z',
  };

  /** `PATCH /field/rutas/:id` devuelve la ruta sin `paradas`. */
  const sinParadas = (ruta: (typeof fieldRutas)[number]) =>
    Object.fromEntries(Object.entries(ruta).filter(([key]) => key !== 'paradas'));

  const almacenamiento = [
    {
      tenant_id: 'tenant-1',
      bucket: 't-tenant-1',
      cuota_bytes: 5368709120,
      usado_bytes: 1610612736,
      disponible_bytes: 3758096384,
      objetos: 3,
      estado: 'activo',
      creado_en: '2026-10-21T10:00:00.000Z',
      actualizado_en: '2026-10-22T10:00:00.000Z',
    },
    {
      tenant_id: 'tenant-2',
      bucket: 't-tenant-2',
      cuota_bytes: 2147483648,
      usado_bytes: 2147483648,
      disponible_bytes: 0,
      objetos: 5,
      estado: 'suspendido',
      creado_en: '2026-10-20T10:00:00.000Z',
      actualizado_en: '2026-10-22T09:00:00.000Z',
    },
  ];

  // R-E-12: suite hermética. Las tarjetas usan imágenes externas de Unsplash;
  // se sirve un pixel local para no depender de DNS/red ni ensuciar R-E-9.
  // Las pruebas visuales desactivan este stub para conservar el placeholder.
  if (options.stubImages !== false) {
    const pixelPng = PIXEL_PNG;
    await page.route(
      (url) => url.hostname === 'images.unsplash.com',
      (route) => route.fulfill({ status: 200, contentType: 'image/png', body: pixelPng }),
    );
  }

  const storefrontOverrides: Record<string, unknown> = {};
  const tiendaDemoResponse = (): Record<string, unknown> => {
    const base = storefrontDe('tienda-demo') as { tienda: Record<string, unknown> };
    return {
      ...base.tienda,
      id: 'tienda-demo',
      empresa_id: 'empresa-demo',
      propietario_usuario_id: 'vendedor-demo',
      vendedor_id: 'vendedor-demo',
      creado_en: '2026-10-21T20:57:47.870Z',
      ...storefrontOverrides,
    };
  };

  await page.route(
    (url) => url.pathname.startsWith('/api/v2/'),
    async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname.replace('/api/v2', '');
      const method = request.method();

      if (method === 'GET' && path === '/configuracion/sitio') {
        await route.fulfill({
          json: {
            background_objeto_id: null,
            background_media_type: null,
            background_url: null,
            background_poster_objeto_id: null,
            background_poster_url: null,
            background_alt: '',
            background_overlay: 35,
            background_position: 'center',
            background_activo: false,
          },
        });
        return;
      }

      if (method === 'GET' && /^\/tiendas\/[^/]+$/.test(path)) {
        const storeId = path.split('/')[2];
        const response = storefrontDe(storeId) as {
          tienda: Record<string, unknown>;
          ofertas: unknown[];
        };
        response.tienda = { ...response.tienda, ...storefrontOverrides };
        await route.fulfill({ json: response });
        return;
      }

      if (method === 'GET' && path === '/orders/admin/todas') {
        const estado = url.searchParams.get('estado');
        await route.fulfill({
          json: estado ? ordenes.filter((orden) => orden.estado === estado) : ordenes,
        });
        return;
      }

      if (method === 'GET' && path === '/orders/empresa') {
        const tiendaId = url.searchParams.get('tiendaId');
        const estado = url.searchParams.get('estado');
        await route.fulfill({
          json: ordenes.filter(
            (orden) =>
              (!tiendaId || orden.tienda_id === tiendaId) && (!estado || orden.estado === estado),
          ),
        });
        return;
      }

      if (method === 'POST' && path === '/orders/empresa') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const items = Array.isArray(payload?.['items'])
          ? (payload?.['items'] as Array<Record<string, unknown>>)
          : [];
        const lineas = items.map((item) => {
          const producto = PRODUCTOS.find((candidate) => candidate.id === String(item['item_id']));
          const cantidad = Number(item['cantidad'] ?? 1);
          return {
            oferta_id: `of-${producto?.id ?? 'x'}`,
            sku: producto?.sku ?? '',
            producto_nombre: producto?.nombre ?? 'Producto',
            cantidad,
            precio_unitario_cents: Math.round((producto?.precio ?? 0) * 100),
            tienda_id: 'tienda-demo',
          };
        });
        const totalCents = lineas.reduce(
          (sum, linea) => sum + linea.precio_unitario_cents * linea.cantidad,
          0,
        );
        const creado = {
          id: `o-${Date.now()}`,
          estado: 'pagada',
          total_cents: totalCents,
          tienda_id: 'tienda-demo',
          comprador_id: null,
          creado_en: new Date().toISOString(),
          items: lineas,
        };
        ordenes.unshift(creado);
        await route.fulfill({ status: 201, json: { data: creado } });
        return;
      }

      if (method === 'GET' && path === '/empresarios/me/ventas') {
        await route.fulfill({ json: companySales });
        return;
      }

      if (method === 'GET' && path === '/empresarios/me/tiendas') {
        await route.fulfill({ json: companyStores });
        return;
      }

      if (method === 'GET' && /^\/orders\/[^/]+\/timeline$/.test(path)) {
        await route.fulfill({
          json: [
            {
              id: 1,
              tipo: 'OrderCreatedEvent',
              payload: {},
              version: 1,
              creado_en: '2026-10-22T15:00:00.000Z',
            },
          ],
        });
        return;
      }

      if (method === 'GET' && /^\/orders\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[2]);
        const orden = ordenes.find((candidate) => candidate.id === id);
        if (orden) {
          await route.fulfill({ json: orden });
          return;
        }
        const pedido = pedidos.find((candidate) => candidate.id === id);
        if (pedido) {
          await route.fulfill({ json: { data: pedido } });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'Orden no encontrada.' } });
        return;
      }

      if (method === 'PATCH' && /^\/orders\/[^/]+\/estado$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[2]);
        const payload = request.postDataJSON() as { estado?: string } | null;
        const orden = ordenes.find((candidate) => candidate.id === id);
        if (orden && payload?.estado) {
          orden.estado = payload.estado;
          orden.actualizado_en = '2026-10-22T15:10:00.000Z';
          await route.fulfill({
            json: {
              id: orden.id,
              cliente_id: orden.comprador_id,
              items: [],
              total: '2300.00',
              total_cents: orden.total_cents,
              estado: orden.estado,
            },
          });
          return;
        }
        await route.fulfill({ status: 400, json: { mensaje: 'Estado inválido.' } });
        return;
      }

      if (method === 'GET' && path === '/admin/inventario') {
        await route.fulfill({
          json: [
            {
              sku: 'SKU-001',
              nombre: 'Teclado Mecánico',
              stock: 12,
              disponible: 10,
              reservado: 2,
              estado: 'disponible',
              precio_base: '1000.00',
              reservas_activas: 2,
              valor_disponible_cents: 1000000,
              valor_total_cents: 1200000,
            },
            {
              sku: 'SKU-002',
              nombre: 'Mouse Gamer',
              stock: 0,
              disponible: 0,
              reservado: 0,
              estado: 'agotado',
              precio_base: '50.00',
              reservas_activas: 0,
              valor_disponible_cents: 0,
              valor_total_cents: 0,
            },
          ],
        });
        return;
      }

      const envelope = (data: unknown, pathname: string, methodName: string) => ({
        data,
        meta: {
          timestamp: '2026-12-29T12:00:00.000Z',
          path: pathname,
          method: methodName,
          statusCode: 200,
        },
      });

      if (method === 'GET' && path === '/admin/envios') {
        await route.fulfill({
          json: envelope(paginarEnvios(envios, url), '/api/v2/admin/envios', 'GET'),
        });
        return;
      }

      if (method === 'POST' && /^\/envios\/[^/]+\/prueba-entrega$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[2]);
        const payload = request.postDataJSON() as {
          receptor?: string;
          notas?: string;
          foto_objeto_id?: string;
          firma_objeto_id?: string;
        } | null;
        const envio = envios.find((candidate) => candidate.id === id);
        if (!envio || !payload?.receptor) {
          await route.fulfill({ status: 404, json: { mensaje: 'Envío no encontrado.' } });
          return;
        }
        Object.assign(envio as Record<string, unknown>, {
          pod_receptor: payload.receptor,
          pod_notas: payload.notas ?? '',
          pod_foto_objeto_id: payload.foto_objeto_id ?? null,
          pod_firma_objeto_id: payload.firma_objeto_id ?? null,
          pod_capturado_en: '2026-12-29T12:00:00.000Z',
        });
        await route.fulfill({
          json: sinMonto(envio),
        });
        return;
      }

      if (method === 'GET' && path === '/empresarios/me/envios') {
        await route.fulfill({
          json: envelope(
            paginarEnvios(envios, url).map((envio) => sinMonto(envio)),
            '/api/v2/empresarios/me/envios',
            'GET',
          ),
        });
        return;
      }

      if (method === 'POST' && /^\/empresarios\/me\/envios\/[^/]+\/asignacion$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[4]);
        const payload = request.postDataJSON() as {
          proveedor_tipo?: 'plataforma' | 'empresa';
        } | null;
        const envio = envios.find((candidate) => candidate.id === id);
        if (!envio || !payload?.proveedor_tipo) {
          await route.fulfill({ status: 404, json: { mensaje: 'Envío no encontrado.' } });
          return;
        }
        envio.proveedor_tipo = payload.proveedor_tipo;
        envio.proveedor_tenant_id =
          payload.proveedor_tipo === 'empresa' ? 'empresa-demo' : 'tenant-plataforma';
        await route.fulfill({
          json: envelope(sinMonto(envio), `/api/v2/empresarios/me/envios/${id}/asignacion`, 'POST'),
        });
        return;
      }

      if (method === 'PATCH' && /^\/envios\/[^/]+\/estado$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[2]);
        const payload = request.postDataJSON() as {
          estado?: 'enviada' | 'entregada' | 'cancelada';
          motivo?: string;
        } | null;
        const envio = envios.find((candidate) => candidate.id === id);
        if (!envio || !payload?.estado) {
          await route.fulfill({ status: 404, json: { mensaje: 'Envío no encontrado.' } });
          return;
        }
        envio.estado = payload.estado;
        await route.fulfill({
          json: envelope(sinMonto(envio), `/api/v2/envios/${id}/estado`, 'PATCH'),
        });
        return;
      }

      if (method === 'GET' && path === '/logistica/zonas') {
        await route.fulfill({ json: { data: fieldZonas, meta: {} } });
        return;
      }

      if (method === 'POST' && path === '/logistica/zonas') {
        const payload = request.postDataJSON() as {
          nombre?: string;
          codigo?: string;
          color?: string | null;
          negocio_id?: string | null;
        } | null;
        const codigo = String(payload?.codigo ?? '')
          .trim()
          .toLowerCase();
        if (!payload?.nombre || !codigo) {
          await route.fulfill({ status: 400, json: { mensaje: 'Datos inválidos.' } });
          return;
        }
        if (fieldZonas.some((zona) => zona.codigo === codigo)) {
          await route.fulfill({ status: 409, json: { mensaje: 'Código duplicado.' } });
          return;
        }
        const nueva = {
          id: `zona-${fieldZonas.length + 1}`,
          empresa_id: 'empresa-demo',
          negocio_id: payload.negocio_id ?? null,
          nombre: payload.nombre,
          codigo,
          color: payload.color ?? null,
          activo: true,
          creado_en: '2026-10-23T10:00:00.000Z',
          actualizado_en: '2026-10-23T10:00:00.000Z',
        };
        fieldZonas.push(nueva);
        await route.fulfill({ status: 201, json: { data: nueva, meta: {} } });
        return;
      }

      if (method === 'PATCH' && /^\/logistica\/zonas\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as {
          nombre?: string;
          codigo?: string;
          color?: string | null;
          activo?: boolean;
        } | null;
        const zona = fieldZonas.find((candidate) => candidate.id === id);
        if (!zona || !payload) {
          await route.fulfill({ status: 404, json: { mensaje: 'Zona no encontrada.' } });
          return;
        }
        if (payload.nombre !== undefined) zona.nombre = payload.nombre;
        if (payload.codigo !== undefined) zona.codigo = payload.codigo.trim().toLowerCase();
        if (payload.color !== undefined) zona.color = payload.color || null;
        if (payload.activo !== undefined) zona.activo = payload.activo;
        zona.actualizado_en = '2026-10-23T10:00:00.000Z';
        await route.fulfill({ json: { data: zona, meta: {} } });
        return;
      }

      if (method === 'DELETE' && /^\/logistica\/zonas\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const index = fieldZonas.findIndex((candidate) => candidate.id === id);
        if (index < 0) {
          await route.fulfill({ status: 404, json: { mensaje: 'Zona no encontrada.' } });
          return;
        }
        fieldZonas.splice(index, 1);
        await route.fulfill({ json: { data: { id, eliminado: true }, meta: {} } });
        return;
      }

      if (method === 'GET' && path === '/logistica/configuracion') {
        await route.fulfill({ json: { data: configuracionLogistica, meta: {} } });
        return;
      }

      if (method === 'PATCH' && path === '/logistica/configuracion') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        if (!payload) {
          await route.fulfill({ status: 400, json: { mensaje: 'Datos inválidos.' } });
          return;
        }
        if (typeof payload['nombre_operacion'] === 'string') {
          configuracionLogistica.nombre_operacion = payload['nombre_operacion'];
        }
        if (payload['telefono_contacto'] !== undefined) {
          configuracionLogistica.telefono_contacto = payload['telefono_contacto'] as string | null;
        }
        if (payload['correo_contacto'] !== undefined) {
          configuracionLogistica.correo_contacto = payload['correo_contacto'] as string | null;
        }
        if (payload['hora_corte'] !== undefined) {
          configuracionLogistica.hora_corte = payload['hora_corte'] as string | null;
        }
        if (typeof payload['permitir_contraentrega'] === 'boolean') {
          configuracionLogistica.permitir_contraentrega = payload['permitir_contraentrega'];
        }
        if (typeof payload['notificar_incidencias'] === 'boolean') {
          configuracionLogistica.notificar_incidencias = payload['notificar_incidencias'];
        }
        configuracionLogistica.configurada = true;
        configuracionLogistica.actualizado_en = '2026-10-23T10:00:00.000Z';
        await route.fulfill({ json: { data: configuracionLogistica, meta: {} } });
        return;
      }

      if (method === 'GET' && path === '/field/rutas') {
        await route.fulfill({ json: fieldRutas });
        return;
      }

      if (method === 'POST' && path === '/field/rutas') {
        const payload = request.postDataJSON() as {
          nombre?: string;
          descripcion?: string;
        } | null;
        if (!payload?.nombre) {
          await route.fulfill({ status: 400, json: { mensaje: 'Nombre requerido.' } });
          return;
        }
        const nueva = {
          ...fieldRutas[0],
          id: `ruta-${Date.now()}`,
          nombre: payload.nombre,
          descripcion: payload.descripcion ?? '',
          estado: 'pendiente',
          personal_asignado_ids: [],
          vehiculo_asignado_id: null,
          fecha_inicio: null,
          fecha_fin: null,
          creado_en: '2026-12-29T12:00:00.000Z',
          actualizado_en: '2026-12-29T12:00:00.000Z',
          paradas: [],
        } as (typeof fieldRutas)[number];
        fieldRutas.push(nueva);
        await route.fulfill({ json: nueva });
        return;
      }

      if (method === 'POST' && /^\/field\/rutas\/[^/]+\/paradas$/.test(path)) {
        const routeId = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as {
          nombre?: string;
          direccion?: string;
          orden?: number;
          tipo?: string;
          envioId?: string;
          podReceptor?: string;
          podNotas?: string;
        } | null;
        const ruta = fieldRutas.find((candidate) => candidate.id === routeId);
        if (!ruta || !payload?.nombre) {
          await route.fulfill({ status: 404, json: { mensaje: 'Ruta no encontrada.' } });
          return;
        }
        const base = fieldRutas[0].paradas[0];
        const nuevaParada = {
          ...base,
          id: `parada-${Date.now()}`,
          ruta_id: routeId,
          orden: Number(payload.orden ?? ruta.paradas.length + 1),
          nombre: payload.nombre,
          direccion: payload.direccion ?? '',
          completada: false,
          tipo: payload.tipo === 'logistica' ? 'logistica' : 'cliente',
          telefono: null,
          referencias: null,
          horario_atencion: null,
          notas: null,
          envio_id: payload.envioId ?? null,
          pod_receptor: payload.podReceptor ?? null,
          pod_notas: payload.podNotas ?? null,
          pedido_id: null,
          cliente_id: null,
          creado_en: '2026-12-29T12:00:00.000Z',
          actualizado_en: '2026-12-29T12:00:00.000Z',
        } as (typeof fieldRutas)[number]['paradas'][number];
        ruta.paradas.push(nuevaParada);
        await route.fulfill({ json: nuevaParada });
        return;
      }

      if (method === 'GET' && path === '/field/personal') {
        await route.fulfill({ json: fieldPersonal });
        return;
      }

      if (method === 'POST' && path === '/field/personal') {
        const payload = request.postDataJSON() as {
          nombre?: string;
          apellido?: string;
          cargo?: string;
          telefono?: string;
          email?: string;
        } | null;
        if (!payload?.nombre) {
          await route.fulfill({ status: 400, json: { mensaje: 'Nombre requerido.' } });
          return;
        }
        const nuevo = {
          ...fieldPersonal[0],
          id: `personal-${Date.now()}`,
          nombre: payload.nombre,
          apellido: payload.apellido ?? '',
          cargo: payload.cargo ?? 'conductor',
          estado: 'activo',
          telefono: payload.telefono ?? null,
          email: payload.email ?? null,
          ruta_asignada_id: null,
          vehiculo_asignado_id: null,
          hora_check_in: null,
          hora_check_out: null,
          ubicacion_lat: null,
          ubicacion_lng: null,
          ubicacion_precision: null,
          ubicacion_ts: null,
          created_at: '2026-12-29T12:00:00.000Z',
          updated_at: '2026-12-29T12:00:00.000Z',
        } as (typeof fieldPersonal)[number];
        fieldPersonal.unshift(nuevo);
        await route.fulfill({ json: nuevo });
        return;
      }

      if (method === 'PATCH' && /^\/field\/personal\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const employee = fieldPersonal.find((candidate) => candidate.id === id);
        if (!employee || !payload) {
          await route.fulfill({ status: 404, json: { mensaje: 'Colaborador no encontrado.' } });
          return;
        }
        if (typeof payload['nombre'] === 'string') employee.nombre = payload['nombre'];
        if (payload['apellido'] !== undefined)
          employee.apellido = String(payload['apellido'] ?? '');
        if (typeof payload['cargo'] === 'string') employee.cargo = payload['cargo'];
        if (typeof payload['estado'] === 'string') employee.estado = payload['estado'];
        if (payload['telefono'] !== undefined) {
          employee.telefono = (payload['telefono'] as string | null) ?? null;
        }
        if (payload['email'] !== undefined)
          employee.email = (payload['email'] as string | null) ?? null;
        employee.updated_at = '2026-12-29T12:30:00.000Z';
        await route.fulfill({ json: { data: employee, meta: {} } });
        return;
      }

      if (method === 'DELETE' && /^\/field\/personal\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const index = fieldPersonal.findIndex((candidate) => candidate.id === id);
        if (index < 0) {
          await route.fulfill({ status: 404, json: { mensaje: 'Colaborador no encontrado.' } });
          return;
        }
        fieldPersonal.splice(index, 1);
        await route.fulfill({ json: { data: { id, eliminado: true }, meta: {} } });
        return;
      }

      if (method === 'GET' && path === '/field/pedidos') {
        await route.fulfill({ json: fieldPedidos });
        return;
      }

      if (method === 'PATCH' && /^\/field\/pedidos\/[^/]+\/estado$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as { estado?: string } | null;
        const pedido = fieldPedidos.find((candidate) => candidate.id === id);
        if (!pedido || !payload?.estado) {
          await route.fulfill({ status: 404, json: { mensaje: 'Pedido no encontrado.' } });
          return;
        }
        pedido.estado = payload.estado;
        pedido.updated_at = '2026-12-29T12:00:00.000Z';
        await route.fulfill({ json: pedido });
        return;
      }

      if (method === 'GET' && path === '/field/clientes') {
        await route.fulfill({ json: fieldClientes });
        return;
      }

      if (method === 'GET' && path === '/logistica/reportes') {
        await route.fulfill({
          json: {
            data: {
              total_envios: 12,
              en_preparacion: 2,
              enviada: 3,
              entregada: 6,
              cancelada: 1,
              monto_total: '12500.50',
              monto_entregado: '6800.00',
            },
            meta: {},
          },
        });
        return;
      }

      if (method === 'GET' && path === '/field/incidencias') {
        await route.fulfill({ json: fieldIncidencias });
        return;
      }

      if (method === 'POST' && path === '/field/incidencias') {
        const payload = request.postDataJSON() as {
          tipo?: string;
          descripcion?: string;
          personalId?: string;
          vehiculoId?: string;
          rutaId?: string;
        } | null;
        if (!payload?.tipo || !payload?.descripcion) {
          await route.fulfill({ status: 400, json: { mensaje: 'Datos incompletos.' } });
          return;
        }
        const nueva = {
          id: `incidencia-${Date.now()}`,
          tenant_id: 'empresa-demo',
          tipo: payload.tipo,
          estado: 'abierta',
          descripcion: payload.descripcion,
          personal_id: payload.personalId ?? null,
          vehiculo_id: payload.vehiculoId ?? null,
          ruta_id: payload.rutaId ?? null,
          resolucion: null,
          synced: true,
          deleted_at: null,
          created_at: '2026-12-29T12:00:00.000Z',
          updated_at: '2026-12-29T12:00:00.000Z',
        } as (typeof fieldIncidencias)[number];
        fieldIncidencias.unshift(nueva);
        await route.fulfill({ json: nueva });
        return;
      }

      if (method === 'PATCH' && /^\/field\/incidencias\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as {
          estado?: string;
          resolucion?: string;
          personalId?: string | null;
          vehiculoId?: string | null;
          rutaId?: string | null;
        } | null;
        const incident = fieldIncidencias.find((candidate) => candidate.id === id);
        if (!incident) {
          await route.fulfill({ status: 404, json: { mensaje: 'Incidencia no encontrada.' } });
          return;
        }
        if (payload?.estado !== undefined) incident.estado = payload.estado;
        if (payload?.resolucion !== undefined) incident.resolucion = payload.resolucion;
        if (payload?.personalId !== undefined) incident.personal_id = payload.personalId;
        if (payload?.vehiculoId !== undefined) incident.vehiculo_id = payload.vehiculoId;
        if (payload?.rutaId !== undefined) incident.ruta_id = payload.rutaId;
        incident.updated_at = '2026-10-23T10:00:00.000Z';
        await route.fulfill({ json: incident });
        return;
      }

      if (method === 'PATCH' && /^\/field\/rutas\/[^/]+\/paradas\/[^/]+$/.test(path)) {
        const routeId = decodeURIComponent(path.split('/')[3]);
        const stopId = decodeURIComponent(path.split('/')[5]);
        const payload = request.postDataJSON() as { completada?: boolean } | null;
        const ruta = fieldRutas.find((candidate) => candidate.id === routeId);
        const parada = ruta?.paradas.find((candidate) => candidate.id === stopId);
        if (!parada || payload?.completada === undefined) {
          await route.fulfill({ status: 404, json: { mensaje: 'Parada no encontrada.' } });
          return;
        }
        parada.completada = payload.completada;
        parada.actualizado_en = '2026-10-23T10:00:00.000Z';
        await route.fulfill({ json: parada });
        return;
      }

      if (method === 'POST' && /^\/field\/rutas\/[^/]+\/asignar$/.test(path)) {
        const routeId = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as {
          personalIds?: string[];
          vehiculoId?: string | null;
        } | null;
        const ruta = fieldRutas.find((candidate) => candidate.id === routeId);
        if (!ruta || !payload) {
          await route.fulfill({ status: 404, json: { mensaje: 'Ruta no encontrada.' } });
          return;
        }
        ruta.personal_asignado_ids = payload.personalIds ?? [];
        ruta.vehiculo_asignado_id = payload.vehiculoId ?? null;
        ruta.actualizado_en = '2026-12-29T12:30:00.000Z';
        await route.fulfill({ json: { data: sinParadas(ruta), meta: {} } });
        return;
      }

      if (method === 'DELETE' && /^\/field\/rutas\/[^/]+$/.test(path)) {
        const routeId = decodeURIComponent(path.split('/')[3]);
        const index = fieldRutas.findIndex((candidate) => candidate.id === routeId);
        if (index < 0) {
          await route.fulfill({ status: 404, json: { mensaje: 'Ruta no encontrada.' } });
          return;
        }
        fieldRutas.splice(index, 1);
        await route.fulfill({ json: { data: { id: routeId, eliminado: true }, meta: {} } });
        return;
      }

      if (method === 'PATCH' && /^\/field\/rutas\/[^/]+$/.test(path)) {
        const routeId = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as {
          estado?: string;
          nombre?: string;
          descripcion?: string;
        } | null;
        const ruta = fieldRutas.find((candidate) => candidate.id === routeId);
        if (!ruta || !payload || (!payload.estado && !payload.nombre)) {
          await route.fulfill({ status: 404, json: { mensaje: 'Ruta no encontrada.' } });
          return;
        }
        if (payload.estado) ruta.estado = payload.estado;
        if (payload.nombre !== undefined) ruta.nombre = payload.nombre;
        if (payload.descripcion !== undefined) ruta.descripcion = payload.descripcion;
        ruta.actualizado_en = '2026-10-23T10:00:00.000Z';
        await route.fulfill({ json: sinParadas(ruta) });
        return;
      }

      if (method === 'GET' && /^\/storage\/public\/objetos\/[^/]+$/.test(path)) {
        await route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL_PNG });
        return;
      }

      if (method === 'POST' && /^\/catalog\/items\/[^/]+\/imagenes$/.test(path)) {
        const itemId = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        await route.fulfill({
          status: 201,
          json: {
            data: {
              id: `img-${Date.now()}`,
              item_id: itemId,
              objeto_id: String(payload?.['objeto_id'] ?? ''),
              orden: Number(payload?.['orden'] ?? 0),
              es_principal: payload?.['es_principal'] === true,
            },
          },
        });
        return;
      }

      if (method === 'DELETE' && /^\/catalog\/items\/[^/]+\/imagenes\/[^/]+$/.test(path)) {
        await route.fulfill({ status: 204, body: '' });
        return;
      }

      if (method === 'GET' && path === '/comercio/proveedores') {
        await route.fulfill({ json: suppliers });
        return;
      }

      if (method === 'POST' && path === '/comercio/proveedores') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const supplier = {
          id: `sup-${Date.now()}`,
          name: String(payload?.['name'] ?? 'Proveedor'),
          ruc: String(payload?.['ruc'] ?? ''),
          phone: String(payload?.['phone'] ?? ''),
          email: String(payload?.['email'] ?? ''),
          address: String(payload?.['address'] ?? ''),
          createdAt: '2026-10-21T10:00:00.000Z',
        };
        suppliers.unshift(supplier);
        await route.fulfill({ status: 201, json: supplier });
        return;
      }

      if (method === 'DELETE' && /^\/comercio\/proveedores\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const index = suppliers.findIndex((supplier) => supplier['id'] === id);
        if (index >= 0) suppliers.splice(index, 1);
        await route.fulfill({ status: 204, body: '' });
        return;
      }

      if (method === 'GET' && path === '/analytics/negocios') {
        await route.fulfill({
          json: {
            empresa_id: 'empresa-demo',
            totales: {
              ordenes: 1,
              clientes_unicos: 1,
              ventas_cents: 230000,
              comisiones_cents: 27600,
              margen_estimado_cents: 202400,
              ticket_promedio_cents: 230000,
            },
            negocios: [
              {
                negocio_id: 'n-1',
                negocio_nombre: 'Tienda Demo',
                ordenes: 1,
                clientes_unicos: 1,
                ventas_cents: 230000,
                comisiones_cents: 27600,
                margen_estimado_cents: 202400,
                ticket_promedio_cents: 230000,
              },
            ],
            evolucion: [
              { negocio_id: 'n-1', periodo: '2026-12', ordenes: 1, ventas_cents: 230000 },
            ],
          },
        });
        return;
      }

      if (method === 'GET' && path === '/analytics/negocios/cohortes') {
        await route.fulfill({
          json: { retencion_mes_1: 50, cohortes: [{ periodo: '2026-12', clientes: 1, meses: [] }] },
        });
        return;
      }

      if (method === 'GET' && path === '/analytics/empresa') {
        await route.fulfill({
          json: {
            data: {
              empresa_id: 'empresa-demo',
              totales: {
                ordenes: 1,
                clientes_unicos: 1,
                ventas_cents: 230000,
                comisiones_cents: 27600,
                margen_estimado_cents: 202400,
                ticket_promedio_cents: 230000,
              },
              negocios: [
                {
                  negocio_id: 'n-1',
                  negocio_nombre: 'Tienda Demo',
                  ordenes: 1,
                  clientes_unicos: 1,
                  ventas_cents: 230000,
                  comisiones_cents: 27600,
                  margen_estimado_cents: 202400,
                  ticket_promedio_cents: 230000,
                },
              ],
              evolucion: [
                { negocio_id: 'n-1', periodo: '2026-12', ordenes: 1, ventas_cents: 230000 },
              ],
              evolucion_total: [{ periodo: '2026-12', ordenes: 1, ventas_cents: 230000 }],
            },
          },
        });
        return;
      }

      if (method === 'GET' && path === '/analytics/empresa/inicio') {
        await route.fulfill({
          json: {
            data: {
              empresa_id: 'empresa-demo',
              actualizado_en: '2026-12-29T10:00:00.000Z',
              comercial: {
                totales: {
                  ordenes: 1,
                  clientes_unicos: 1,
                  ventas_cents: 230000,
                  comisiones_cents: 27600,
                  margen_estimado_cents: 202400,
                  ticket_promedio_cents: 230000,
                },
                evolucion: [{ periodo: '2026-12', ordenes: 1, ventas_cents: 230000 }],
                negocios: [
                  {
                    negocio_id: 'n-1',
                    negocio_nombre: 'Tienda Demo',
                    ordenes: 1,
                    clientes_unicos: 1,
                    ventas_cents: 230000,
                    margen_estimado_cents: 202400,
                  },
                ],
              },
              clientes: {
                totales: {
                  ordenes: 1,
                  clientes_unicos: 1,
                  ventas_cents: 230000,
                  comisiones_cents: 27600,
                  margen_estimado_cents: 202400,
                  ticket_promedio_cents: 230000,
                },
                retencion: { cohortes: 1, clientes: 1, retencion_mes_1_pct: 50 },
                cohortes: [
                  {
                    periodo: '2026-12',
                    clientes: 1,
                    meses: [
                      { indice: 0, retencion_pct: 100 },
                      { indice: 1, retencion_pct: 50 },
                    ],
                  },
                ],
              },
            },
          },
        });
        return;
      }

      if (method === 'GET' && path === '/orders/empresa/resumen') {
        // regression: e2e-company-home-date-timezone — la fecha debe seguir la zona del navegador.
        const fechaHoy = localDateKey();
        await route.fulfill({
          json: {
            data: {
              empresa_id: 'empresa-demo',
              actualizado_en: '2026-12-29T10:00:00.000Z',
              totales: {
                pedidos: 1,
                pedidos_cobrados: 1,
                pedidos_por_confirmar: 0,
                pedidos_cancelados: 0,
                pedidos_devueltos: 0,
                ventas_cobradas_cents: 230000,
                ventas_creadas_cents: 230000,
                ticket_promedio_cents: 230000,
                clientes_unicos: 1,
              },
              por_estado: [{ estado: 'pagada', ordenes: 1, total_cents: 230000 }],
              serie_diaria: [
                { fecha: fechaHoy, ordenes: 1, ventas_cents: 230000, por_confirmar: 0 },
              ],
            },
          },
        });
        return;
      }

      if (method === 'GET' && path === '/empresarios/me/liquidaciones') {
        await route.fulfill({
          json: [
            {
              id: 'l-1',
              empresa_id: 'empresa-demo',
              negocio_id: 'n-1',
              periodo_inicio: '2026-12-01',
              periodo_fin: '2026-12-15',
              monto_cents: 27600,
              estado: 'pendiente',
              creado_en: '2026-12-15T00:00:00.000Z',
            },
          ],
        });
        return;
      }

      if (method === 'GET' && path === '/empresarios/me/reportes/negocios') {
        await route.fulfill({
          json: [
            {
              negocio_id: 'n-1',
              negocio_nombre: 'Tienda Demo',
              ordenes: 1,
              ventas_cents: 230000,
              comisiones_cents: 27600,
              empresario_cents: 202400,
            },
          ],
        });
        return;
      }

      if (method === 'GET' && path === '/finanzas/cuentas') {
        await route.fulfill({ json: accountingAccounts });
        return;
      }

      if (method === 'POST' && path === '/finanzas/cuentas') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const account = {
          codigo: String(payload?.['codigo'] ?? ''),
          nombre: String(payload?.['nombre'] ?? ''),
          tipo: String(payload?.['tipo'] ?? 'ACTIVO'),
          naturaleza: String(payload?.['naturaleza'] ?? 'DEUDORA'),
          nivel: 3,
          estado: 'activa',
        };
        accountingAccounts.unshift(account);
        await route.fulfill({ status: 201, json: account });
        return;
      }

      if (method === 'GET' && path === '/finanzas/asientos') {
        await route.fulfill({ json: accountingJournals });
        return;
      }

      if (method === 'POST' && path === '/finanzas/asientos') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const journal = {
          id: `j-${Date.now()}`,
          fecha: String(payload?.['fecha'] ?? ''),
          concepto: String(payload?.['concepto'] ?? ''),
          tipo: 'MANUAL',
          moneda: 'NIO',
          estado: 'registrado',
          creado_por: null,
          creado_en: new Date().toISOString(),
          debe_cents: 0,
          haber_cents: 0,
          detalles: payload?.['detalles'] ?? [],
        };
        accountingJournals.unshift(journal);
        await route.fulfill({ status: 201, json: journal });
        return;
      }

      if (method === 'POST' && /^\/finanzas\/asientos\/[^/]+\/anular$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const found = accountingJournals.find((item) => item['id'] === id);
        if (found) {
          found['estado'] = 'anulado';
          await route.fulfill({ json: found });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'Asiento no encontrado.' } });
        return;
      }

      if (method === 'GET' && /^\/finanzas\/libro-mayor\/[^/]+$/.test(path)) {
        const code = decodeURIComponent(path.split('/')[3]);
        await route.fulfill({
          json: {
            cuenta: accountingAccounts.find((item) => item['codigo'] === code) ?? null,
            saldo_inicial_cents: 0,
            saldo_final_cents: 100000,
            movimientos: [
              {
                fecha: '2026-12-09',
                concepto: 'Aporte de capital',
                debe_cents: 100000,
                haber_cents: 0,
              },
            ],
          },
        });
        return;
      }

      if (method === 'GET' && path === '/finanzas/tablero') {
        await route.fulfill({
          json: {
            periodo: '2026-12',
            kpis: {
              periodo: '2026-12',
              gmv_cents: 230000,
              pedidos_pagados: 1,
              pedidos_entregados: 1,
              ingresos_comisiones_cents: 27600,
              devoluciones: 0,
              vendedores_activos: 1,
            },
            alertas: [],
          },
        });
        return;
      }

      if (method === 'GET' && path === '/finanzas/proyecciones') {
        await route.fulfill({
          json: [
            {
              id: 'p-1',
              nombre: 'Plan 2027',
              horizonte_meses: 12,
              creado_en: '2026-12-01T00:00:00.000Z',
            },
          ],
        });
        return;
      }

      if (method === 'GET' && path === '/finanzas/punto-equilibrio') {
        await route.fulfill({
          json: {
            punto_equilibrio_caja_cents: 100000,
            pedidos_equilibrio_caja: 20,
            margen_seguridad_por_mes: [],
          },
        });
        return;
      }

      if (method === 'GET' && path === '/finanzas/jurisdicciones') {
        await route.fulfill({ json: taxJurisdictions });
        return;
      }

      if (method === 'PATCH' && /^\/finanzas\/jurisdicciones\/[^/]+$/.test(path)) {
        const code = decodeURIComponent(path.split('/')[3]);
        const found = taxJurisdictions.find((item) => item['codigo_pais'] === code);
        if (found) {
          const payload = request.postDataJSON() as Record<string, unknown> | null;
          if (payload?.['nombre']) found['nombre'] = String(payload['nombre']);
          if (payload?.['activa'] !== undefined) found['activa'] = payload['activa'];
          if (payload?.['tasa_iva_por_mil'] !== undefined)
            found['tasa_iva'] = Number(payload['tasa_iva_por_mil']) / 10;
          if (payload?.['tasa_ir_por_mil'] !== undefined)
            found['tasa_ir'] = Number(payload['tasa_ir_por_mil']) / 10;
          await route.fulfill({ json: found });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'Jurisdicción no encontrada.' } });
        return;
      }

      if (method === 'GET' && /^\/finanzas\/jurisdicciones\/[^/]+\/tasas$/.test(path)) {
        await route.fulfill({ json: taxRates });
        return;
      }

      if (method === 'PUT' && /^\/finanzas\/jurisdicciones\/[^/]+\/tasas$/.test(path)) {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const rows = Array.isArray(payload?.['tasas'])
          ? (payload?.['tasas'] as Array<Record<string, unknown>>)
          : [];
        taxRates.splice(
          0,
          taxRates.length,
          ...rows.map((row) => ({
            codigo: String(row['codigo'] ?? ''),
            nombre: String(row['nombre'] ?? ''),
            tasa: Number(row['tasa_por_mil'] ?? 0) / 10,
            exenta: row['exenta'] === true,
            activa: row['activa'] !== false,
          })),
        );
        await route.fulfill({ json: taxRates });
        return;
      }

      if (method === 'GET' && path === '/finanzas/declaraciones') {
        await route.fulfill({ json: taxDeclarations });
        return;
      }

      if (method === 'POST' && path === '/finanzas/declaraciones/generar') {
        await route.fulfill({ json: taxDeclarations });
        return;
      }

      if (method === 'POST' && /^\/finanzas\/declaraciones\/[^/]+\/(presentar|pagar)$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const action = path.split('/')[4];
        const found = taxDeclarations.find((item) => item['id'] === id);
        if (found) {
          found['estado'] = action === 'presentar' ? 'presentada' : 'pagada';
          await route.fulfill({ json: found });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'Declaración no encontrada.' } });
        return;
      }

      if (method === 'GET' && path === '/finanzas/comprobantes') {
        await route.fulfill({ json: billingInvoices });
        return;
      }

      if (method === 'GET' && /^\/finanzas\/comprobantes\/[^/]+\/pdf$/.test(path)) {
        await route.fulfill({
          status: 200,
          contentType: 'application/pdf',
          body: '%PDF-1.4 comprobante',
        });
        return;
      }

      if (method === 'GET' && path === '/finanzas/configuracion-fiscal') {
        await route.fulfill({ json: fiscalConfig });
        return;
      }

      if (method === 'PUT' && path === '/finanzas/configuracion-fiscal') {
        const payload = (request.postDataJSON() ?? {}) as Record<string, unknown>;
        Object.assign(fiscalConfig, payload);
        fiscalConfig['certificacion_estado'] = payload['facturacion_electronica']
          ? 'piloto_sin_comprobante'
          : 'no_aplica';
        await route.fulfill({ json: fiscalConfig });
        return;
      }

      if (method === 'GET' && /^\/tienda\/items\/[^/]+\/resenas$/.test(path)) {
        await route.fulfill({
          json: {
            items: publicReviews,
            total: publicReviews.length,
            promedio: 5,
            pagina: 1,
            limite: 20,
            paginas: 1,
          },
        });
        return;
      }

      if (method === 'POST' && path === '/comprador/resenas') {
        const payload = (request.postDataJSON() ?? {}) as Record<string, unknown>;
        const review = {
          id: `rev-${Date.now()}`,
          empresa_id: 'empresa-demo',
          item_id: String(payload['item_id'] ?? ''),
          comprador_id: 'comprador-demo',
          calificacion: Number(payload['calificacion'] ?? 5),
          titulo: String(payload['titulo'] ?? ''),
          comentario: String(payload['comentario'] ?? ''),
          estado: 'publicada',
          compra_verificada: true,
          order_id: payload['order_id'] ?? null,
          creado_en: new Date().toISOString(),
          actualizado_en: new Date().toISOString(),
        };
        await route.fulfill({ status: 201, json: review });
        return;
      }

      if (method === 'POST' && path === '/finanzas/comprobantes') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const invoice = {
          id: `inv-${Date.now()}`,
          serie: 'FAC',
          numero: String(billingInvoices.length + 1).padStart(6, '0'),
          estado: 'emitida',
          base_gravada_cents: 100000,
          iva_cents: 15000,
          total_cents: 115000,
          emitido_en: new Date().toISOString(),
          creado_en: new Date().toISOString(),
          parte_id: payload?.['parte_id'] ?? null,
          datos_cliente: {
            razon_social: String(payload?.['razon_social'] ?? 'Cliente'),
            ruc: String(payload?.['ruc'] ?? ''),
          },
        };
        billingInvoices.unshift(invoice);
        await route.fulfill({ status: 201, json: invoice });
        return;
      }

      if (method === 'GET' && path === '/comercio/clientes') {
        const carteraVendedor = CLIENTES.map((cliente) => ({
          id: cliente.id,
          name: cliente.nombre,
          phone: cliente.telefono,
          email: cliente.email,
          company: '',
          source: 'manual',
          createdAt: '2026-10-21T10:00:00.000Z',
        }));
        await route.fulfill({ json: [...clients, ...carteraVendedor] });
        return;
      }

      if (method === 'POST' && path === '/comercio/clientes') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const client = {
          id: `client-${Date.now()}`,
          name: String(payload?.['name'] ?? 'Cliente'),
          phone: String(payload?.['phone'] ?? ''),
          email: String(payload?.['email'] ?? ''),
          company: String(payload?.['company'] ?? ''),
          buyerId: String(payload?.['buyerId'] ?? ''),
          source: 'manual',
          createdAt: new Date().toISOString(),
        };
        clients.unshift(client);
        await route.fulfill({ status: 201, json: client });
        return;
      }

      if (method === 'POST' && path === '/comercio/clientes/importar') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const rows = Array.isArray(payload?.['clientes'])
          ? (payload?.['clientes'] as unknown[])
          : [];
        let imported = 0;
        for (const row of rows) {
          const item = row as Record<string, unknown>;
          const name = String(item?.['name'] ?? '').trim();
          if (!name) continue;
          clients.unshift({
            id: `client-${Date.now()}-${imported}`,
            name,
            phone: String(item?.['phone'] ?? ''),
            email: String(item?.['email'] ?? ''),
            company: String(item?.['company'] ?? ''),
            buyerId: String(item?.['buyerId'] ?? ''),
            source: 'import',
            createdAt: new Date().toISOString(),
          });
          imported += 1;
        }
        await route.fulfill({ json: { imported, skipped: rows.length - imported, errors: [] } });
        return;
      }

      if (method === 'GET' && path === '/comercio/compras') {
        await route.fulfill({ json: purchases });
        return;
      }

      if (method === 'POST' && path === '/comercio/compras') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        await route.fulfill({ status: 201, json: registrarCompra(payload) });
        return;
      }

      if (method === 'POST' && path === '/comercio/compras/directas') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        await route.fulfill({
          status: 201,
          json: registrarCompra({
            ...payload,
            status: 'recibida',
            origin: 'directa',
            lines: [
              {
                id: `line-${Date.now()}`,
                productId: null,
                name: String(payload?.['concept'] ?? 'Compra directa'),
                sku: '',
                quantity: 1,
                unitCostCents: Number(payload?.['amountCents'] ?? 0),
                salePriceCents: null,
              },
            ],
          }),
        });
        return;
      }

      if (method === 'POST' && path === '/comercio/compras/producto-nuevo') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        await route.fulfill({
          status: 201,
          json: registrarCompra({
            ...payload,
            status: 'recibida',
            origin: 'productos',
            costType: 'inventario',
            lines: [
              {
                id: `line-${Date.now()}`,
                productId: null,
                name: String(payload?.['productName'] ?? ''),
                sku: String(payload?.['sku'] ?? ''),
                quantity: Number(payload?.['quantity'] ?? 1),
                unitCostCents: Number(payload?.['unitCostCents'] ?? 0),
                salePriceCents: Number(payload?.['salePriceCents'] ?? 0),
              },
            ],
          }),
        });
        return;
      }

      if (method === 'POST' && /^\/comercio\/compras\/[^/]+\/anular$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const compra = purchases.find((candidate) => candidate['id'] === id);
        if (compra) {
          compra['status'] = 'anulada';
          compra['updatedAt'] = new Date().toISOString();
          await route.fulfill({ json: compra });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'Compra no encontrada.' } });
        return;
      }

      if (method === 'DELETE' && /^\/comercio\/compras\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const index = purchases.findIndex((compra) => compra['id'] === id);
        if (index >= 0) purchases.splice(index, 1);
        await route.fulfill({ status: 200, body: '' });
        return;
      }

      if (method === 'GET' && path === '/comercio/ordenes-compra') {
        await route.fulfill({ json: purchaseOrders });
        return;
      }

      if (method === 'POST' && path === '/comercio/ordenes-compra') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const lines = Array.isArray(payload?.['lines']) ? (payload?.['lines'] as unknown[]) : [];
        const ahora = new Date().toISOString();
        const orden = {
          id: `order-${Date.now()}`,
          number: String(payload?.['number'] ?? 'OC-0001'),
          date: String(payload?.['date'] ?? ahora.slice(0, 10)),
          supplierId: payload?.['supplierId'] ?? null,
          supplierName: String(payload?.['supplierName'] ?? ''),
          lines,
          status: 'pendiente',
          totalCents: totalLineasCompra(lines),
          notes: String(payload?.['notes'] ?? ''),
          createdAt: ahora,
        };
        purchaseOrders.unshift(orden);
        await route.fulfill({ status: 201, json: orden });
        return;
      }

      if (method === 'POST' && /^\/comercio\/ordenes-compra\/[^/]+\/convertir$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const orden = purchaseOrders.find((candidate) => candidate['id'] === id);
        if (orden) {
          orden['status'] = 'convertida';
          await route.fulfill({ json: orden });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'Orden no encontrada.' } });
        return;
      }

      if (method === 'POST' && /^\/comercio\/ordenes-compra\/[^/]+\/anular$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const orden = purchaseOrders.find((candidate) => candidate['id'] === id);
        if (orden) {
          orden['status'] = 'anulada';
          await route.fulfill({ json: orden });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'Orden no encontrada.' } });
        return;
      }

      if (method === 'GET' && path === '/comercio/configuracion-documentos') {
        await route.fulfill({ json: documentSettings });
        return;
      }

      if (method === 'PUT' && path === '/comercio/configuracion-documentos') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        documentSettings = { ...documentSettings, ...payload };
        await route.fulfill({ json: documentSettings });
        return;
      }

      if (method === 'GET' && path === '/comercio/gastos') {
        await route.fulfill({ json: expenses });
        return;
      }

      if (method === 'POST' && path === '/comercio/gastos') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const gasto = {
          id: `expense-${Date.now()}`,
          date: String(payload?.['date'] ?? ''),
          concept: String(payload?.['concept'] ?? ''),
          category: String(payload?.['category'] ?? 'otros'),
          type: String(payload?.['type'] ?? 'inmediato'),
          amountCents: Number(payload?.['amountCents'] ?? 0),
          paymentMethod: String(payload?.['paymentMethod'] ?? 'efectivo'),
          status: 'pendiente',
          includesVat: payload?.['includesVat'] === true,
          irRetentionCents: Number(payload?.['irRetentionCents'] ?? 0),
          beneficiary: String(payload?.['beneficiary'] ?? ''),
          notes: String(payload?.['notes'] ?? ''),
          scheduledFor: String(payload?.['scheduledFor'] ?? ''),
          recurrence: String(payload?.['recurrence'] ?? ''),
          createdAt: new Date().toISOString(),
        };
        expenses.unshift(gasto);
        await route.fulfill({ status: 201, json: gasto });
        return;
      }

      if (method === 'PATCH' && /^\/comercio\/gastos\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const gasto = expenses.find((candidate) => candidate['id'] === id);
        if (gasto) {
          Object.assign(gasto, request.postDataJSON() ?? {});
          await route.fulfill({ json: gasto });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'Gasto no encontrado.' } });
        return;
      }

      if (method === 'POST' && /^\/comercio\/gastos\/[^/]+\/(pagar|cancelar)$/.test(path)) {
        const parts = path.split('/');
        const id = decodeURIComponent(parts[3]);
        const action = parts[4];
        const gasto = expenses.find((candidate) => candidate['id'] === id);
        if (gasto) {
          gasto['status'] = action === 'pagar' ? 'pagado' : 'cancelado';
          await route.fulfill({ json: gasto });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'Gasto no encontrado.' } });
        return;
      }

      if (method === 'DELETE' && /^\/comercio\/gastos\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const index = expenses.findIndex((gasto) => gasto['id'] === id);
        if (index >= 0) expenses.splice(index, 1);
        await route.fulfill({ status: 200, body: '' });
        return;
      }

      if (method === 'GET' && path === '/comercio/bancos-cuentas') {
        await route.fulfill({ json: bankAccounts });
        return;
      }

      if (method === 'POST' && path === '/comercio/bancos-cuentas') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const cuenta = {
          id: `bank-${Date.now()}`,
          bank: String(payload?.['bank'] ?? ''),
          alias: String(payload?.['alias'] ?? ''),
          accountNumber: String(payload?.['accountNumber'] ?? ''),
          type: String(payload?.['type'] ?? 'ahorro'),
          balanceCents: Number(payload?.['balanceCents'] ?? 0),
          createdAt: new Date().toISOString(),
        };
        bankAccounts.unshift(cuenta);
        await route.fulfill({ status: 201, json: cuenta });
        return;
      }

      if (method === 'PATCH' && /^\/comercio\/bancos-cuentas\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const cuenta = bankAccounts.find((candidate) => candidate['id'] === id);
        if (cuenta) {
          Object.assign(cuenta, request.postDataJSON() ?? {});
          await route.fulfill({ json: cuenta });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'Cuenta no encontrada.' } });
        return;
      }

      if (method === 'DELETE' && /^\/comercio\/bancos-cuentas\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const index = bankAccounts.findIndex((cuenta) => cuenta['id'] === id);
        if (index >= 0) bankAccounts.splice(index, 1);
        await route.fulfill({ status: 200, body: '' });
        return;
      }

      if (method === 'GET' && path === '/comercio/cuentas-por-pagar') {
        await route.fulfill({ json: payables });
        return;
      }

      if (method === 'POST' && path === '/comercio/cuentas-por-pagar') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const cuenta = {
          id: `payable-${Date.now()}`,
          supplier: String(payload?.['supplier'] ?? ''),
          concept: String(payload?.['concept'] ?? ''),
          dueDate: String(payload?.['dueDate'] ?? ''),
          amountCents: Number(payload?.['amountCents'] ?? 0),
          status: 'pendiente',
          paidAt: '',
          createdAt: new Date().toISOString(),
        };
        payables.unshift(cuenta);
        await route.fulfill({ status: 201, json: cuenta });
        return;
      }

      if (method === 'POST' && /^\/comercio\/cuentas-por-pagar\/[^/]+\/pagar$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const cuenta = payables.find((candidate) => candidate['id'] === id);
        if (cuenta) {
          cuenta['status'] = 'pagada';
          cuenta['paidAt'] = new Date().toISOString().slice(0, 10);
          await route.fulfill({ json: cuenta });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'Cuenta no encontrada.' } });
        return;
      }

      if (method === 'DELETE' && /^\/comercio\/cuentas-por-pagar\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const index = payables.findIndex((cuenta) => cuenta['id'] === id);
        if (index >= 0) payables.splice(index, 1);
        await route.fulfill({ status: 200, body: '' });
        return;
      }

      if (method === 'GET' && path === '/comercio/caja/metodos-pago') {
        await route.fulfill({ json: paymentMethods });
        return;
      }

      if (method === 'POST' && path === '/comercio/caja/metodos-pago') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const method = {
          id: `method-${Date.now()}`,
          name: String(payload?.['name'] ?? ''),
          kind: String(payload?.['kind'] ?? 'otro'),
          icon: String(payload?.['icon'] ?? 'payments'),
          active: payload?.['active'] !== false,
          createdAt: new Date().toISOString(),
        };
        paymentMethods.push(method);
        await route.fulfill({ status: 201, json: method });
        return;
      }

      if (method === 'PATCH' && /^\/comercio\/caja\/metodos-pago\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const found = paymentMethods.find((candidate) => candidate['id'] === id);
        if (found) {
          Object.assign(found, request.postDataJSON() ?? {});
          await route.fulfill({ json: found });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'Método no encontrado.' } });
        return;
      }

      if (method === 'DELETE' && /^\/comercio\/caja\/metodos-pago\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const index = paymentMethods.findIndex((candidate) => candidate['id'] === id);
        if (index >= 0) paymentMethods.splice(index, 1);
        await route.fulfill({ status: 200, body: '' });
        return;
      }

      if (method === 'GET' && path === '/comercio/caja/movimientos') {
        await route.fulfill({ json: cashMovements });
        return;
      }

      if (method === 'POST' && path === '/comercio/caja/movimientos') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const movement = {
          id: `cash-${Date.now()}`,
          date: String(payload?.['date'] ?? ''),
          type: String(payload?.['type'] ?? 'ingreso'),
          concept: String(payload?.['concept'] ?? ''),
          amountCents: Number(payload?.['amountCents'] ?? 0),
          paymentMethod: String(payload?.['paymentMethod'] ?? 'efectivo'),
          category: String(payload?.['category'] ?? 'otro'),
          currency: String(payload?.['currency'] ?? 'NIO'),
          originalAmountCents: Number(payload?.['originalAmountCents'] ?? 0),
          exchangeRate: Number(payload?.['exchangeRate'] ?? 1),
          reference: String(payload?.['reference'] ?? ''),
          observations: String(payload?.['observations'] ?? ''),
          source: String(payload?.['source'] ?? 'manual'),
          status: 'completado',
          createdAt: new Date().toISOString(),
        };
        cashMovements.unshift(movement);
        await route.fulfill({ status: 201, json: movement });
        return;
      }

      if (method === 'POST' && /^\/comercio\/caja\/movimientos\/[^/]+\/anular$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[4]);
        const found = cashMovements.find((candidate) => candidate['id'] === id);
        if (found) {
          found['status'] = 'anulado';
          await route.fulfill({ json: found });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'Movimiento no encontrado.' } });
        return;
      }

      if (method === 'DELETE' && /^\/comercio\/caja\/movimientos\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[4]);
        const index = cashMovements.findIndex((candidate) => candidate['id'] === id);
        if (index >= 0) cashMovements.splice(index, 1);
        await route.fulfill({ status: 200, body: '' });
        return;
      }

      if (method === 'GET' && path === '/comercio/caja/cierres') {
        await route.fulfill({ json: cashClosures });
        return;
      }

      if (method === 'POST' && path === '/comercio/caja/cierres') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const date = String(payload?.['date'] ?? '');
        const counted = Number(payload?.['countedBalanceCents'] ?? 0);
        const completados = cashMovements.filter((item) => item['status'] === 'completado');
        const income = completados
          .filter((item) => item['type'] === 'ingreso')
          .reduce((sum, item) => sum + Number(item['amountCents'] ?? 0), 0);
        const expense = completados
          .filter((item) => item['type'] === 'egreso')
          .reduce((sum, item) => sum + Number(item['amountCents'] ?? 0), 0);
        const closure = {
          id: `closure-${Date.now()}`,
          date,
          openingBalanceCents: 0,
          incomeCents: income,
          expenseCents: expense,
          expectedBalanceCents: income - expense,
          countedBalanceCents: counted,
          differenceCents: counted - (income - expense),
          movementsCount: completados.length,
          notes: String(payload?.['notes'] ?? ''),
          closedAt: new Date().toISOString(),
        };
        cashClosures.unshift(closure);
        await route.fulfill({ status: 201, json: closure });
        return;
      }

      if (method === 'GET' && path === '/comercio/caja/chica/fondo') {
        await route.fulfill({ json: pettyFund });
        return;
      }

      if (method === 'PUT' && path === '/comercio/caja/chica/fondo') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        pettyFund = {
          amountCents: Number(payload?.['amountCents'] ?? 0),
          responsible: String(payload?.['responsible'] ?? ''),
          updatedAt: new Date().toISOString(),
        };
        await route.fulfill({ json: pettyFund });
        return;
      }

      if (method === 'GET' && path === '/comercio/caja/chica/movimientos') {
        await route.fulfill({ json: pettyMovements });
        return;
      }

      if (method === 'POST' && path === '/comercio/caja/chica/movimientos') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const movement = {
          id: `petty-${Date.now()}`,
          date: String(payload?.['date'] ?? ''),
          type: String(payload?.['type'] ?? 'gasto'),
          concept: String(payload?.['concept'] ?? ''),
          amountCents: Number(payload?.['amountCents'] ?? 0),
          createdAt: new Date().toISOString(),
        };
        pettyMovements.unshift(movement);
        await route.fulfill({ status: 201, json: movement });
        return;
      }

      if (method === 'GET' && path === '/comercio/caja/transferencias') {
        await route.fulfill({ json: cashTransfers });
        return;
      }

      if (method === 'POST' && path === '/comercio/caja/transferencias') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const amount = Number(payload?.['amountCents'] ?? 0);
        if (payload?.['fromKind'] === 'bank') {
          const account = bankAccounts.find((item) => item['id'] === payload?.['fromId']);
          if (account) account['balanceCents'] = Number(account['balanceCents'] ?? 0) - amount;
        }
        if (payload?.['toKind'] === 'bank') {
          const account = bankAccounts.find((item) => item['id'] === payload?.['toId']);
          if (account) account['balanceCents'] = Number(account['balanceCents'] ?? 0) + amount;
        }
        const transfer = {
          id: `transfer-${Date.now()}`,
          date: String(payload?.['date'] ?? ''),
          fromId: String(payload?.['fromId'] ?? ''),
          fromLabel: String(payload?.['fromLabel'] ?? ''),
          fromKind: String(payload?.['fromKind'] ?? 'cash'),
          toId: String(payload?.['toId'] ?? ''),
          toLabel: String(payload?.['toLabel'] ?? ''),
          toKind: String(payload?.['toKind'] ?? 'bank'),
          amountCents: amount,
          concept: String(payload?.['concept'] ?? 'Transferencia interna'),
          notes: String(payload?.['notes'] ?? ''),
          status: 'completado',
          createdAt: new Date().toISOString(),
        };
        cashTransfers.unshift(transfer);
        for (const type of ['egreso', 'ingreso']) {
          cashMovements.unshift({
            id: `${transfer.id}-${type}`,
            date: transfer.date,
            type,
            concept: transfer.concept,
            amountCents: amount,
            paymentMethod: 'transferencia',
            category: 'transferencia',
            currency: 'NIO',
            originalAmountCents: amount,
            exchangeRate: 1,
            reference: transfer.id,
            observations: transfer.notes,
            source: 'transferencia',
            status: 'completado',
            transferId: transfer.id,
            createdAt: transfer.createdAt,
          });
        }
        await route.fulfill({ status: 201, json: transfer });
        return;
      }

      if (method === 'POST' && /^\/comercio\/caja\/transferencias\/[^/]+\/anular$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[4]);
        const found = cashTransfers.find((candidate) => candidate['id'] === id);
        if (!found) {
          await route.fulfill({ status: 404, json: { mensaje: 'Transferencia no encontrada.' } });
          return;
        }
        found['status'] = 'anulado';
        const amount = Number(found['amountCents'] ?? 0);
        if (found['fromKind'] === 'bank') {
          const account = bankAccounts.find((item) => item['id'] === found['fromId']);
          if (account) account['balanceCents'] = Number(account['balanceCents'] ?? 0) + amount;
        }
        if (found['toKind'] === 'bank') {
          const account = bankAccounts.find((item) => item['id'] === found['toId']);
          if (account) account['balanceCents'] = Number(account['balanceCents'] ?? 0) - amount;
        }
        for (const movement of cashMovements) {
          if (movement['transferId'] === id) movement['status'] = 'anulado';
        }
        await route.fulfill({ json: found });
        return;
      }

      if (method === 'GET' && path === '/admin/ubicaciones') {
        await route.fulfill({ json: locations });
        return;
      }

      if (method === 'POST' && path === '/admin/ubicaciones') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const location = {
          id: `loc-${Date.now()}`,
          empresa_id: 'empresa-demo',
          negocio_id: null,
          codigo: String(payload?.['codigo'] ?? ''),
          nombre: String(payload?.['nombre'] ?? 'Ubicación'),
          tipo: String(payload?.['tipo'] ?? 'bodega'),
          direccion: String(payload?.['direccion'] ?? ''),
          predeterminada: Boolean(payload?.['predeterminada']),
          activo: true,
          creado_en: '2026-10-21T10:00:00.000Z',
          actualizado_en: '2026-10-21T10:00:00.000Z',
        };
        locations.unshift(location);
        await route.fulfill({ status: 201, json: location });
        return;
      }

      if (method === 'PATCH' && /^\/admin\/ubicaciones\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const location = locations.find((candidate) => candidate['id'] === id);
        if (!location) {
          await route.fulfill({ status: 404, json: { mensaje: 'Ubicación no encontrada.' } });
          return;
        }
        for (const key of ['codigo', 'nombre', 'tipo', 'direccion']) {
          if (payload?.[key] !== undefined) location[key] = String(payload[key]);
        }
        if (payload?.['predeterminada'] !== undefined)
          location['predeterminada'] = Boolean(payload['predeterminada']);
        if (payload?.['activo'] !== undefined) location['activo'] = Boolean(payload['activo']);
        location['actualizado_en'] = '2026-10-21T10:30:00.000Z';
        await route.fulfill({ json: location });
        return;
      }

      if (method === 'GET' && /^\/admin\/ubicaciones\/[^/]+\/stock$/.test(path)) {
        const locationId = decodeURIComponent(path.split('/')[3]);
        await route.fulfill({
          json: locationStock.filter((row) => row['ubicacion_id'] === locationId),
        });
        return;
      }

      if (method === 'GET' && /^\/admin\/ubicaciones\/items\/[^/]+\/stock$/.test(path)) {
        const itemId = decodeURIComponent(path.split('/')[4]);
        await route.fulfill({
          json: locationStock.filter((row) => row['item_id'] === itemId),
        });
        return;
      }

      if (method === 'PUT' && /^\/admin\/ubicaciones\/[^/]+\/stock\/[^/]+$/.test(path)) {
        const locationId = decodeURIComponent(path.split('/')[3]);
        const itemId = decodeURIComponent(path.split('/')[5]);
        const payload = request.postDataJSON() as { stock?: number } | null;
        const row = locationStock.find(
          (candidate) =>
            candidate['ubicacion_id'] === locationId && candidate['item_id'] === itemId,
        );
        if (!row) {
          await route.fulfill({ status: 404, json: { mensaje: 'Stock no encontrado.' } });
          return;
        }
        row['stock'] = Number(payload?.stock ?? 0);
        row['stock_total'] = locationStock
          .filter((candidate) => candidate['item_id'] === itemId)
          .reduce((sum, candidate) => sum + Number(candidate['stock'] ?? 0), 0);
        await route.fulfill({ json: row });
        return;
      }

      if (method === 'POST' && path === '/admin/ubicaciones/transferencias') {
        const payload = request.postDataJSON() as {
          item_id?: string;
          origen_id?: string;
          destino_id?: string;
          cantidad?: number;
        } | null;
        const quantity = Number(payload?.cantidad ?? 0);
        const origin = locationStock.find(
          (row) =>
            row['ubicacion_id'] === payload?.origen_id && row['item_id'] === payload?.item_id,
        );
        const destination = locationStock.find(
          (row) =>
            row['ubicacion_id'] === payload?.destino_id && row['item_id'] === payload?.item_id,
        );
        if (origin) origin['stock'] = Number(origin['stock'] ?? 0) - quantity;
        if (destination) destination['stock'] = Number(destination['stock'] ?? 0) + quantity;
        await route.fulfill({ status: 201, json: { id: `tr-${Date.now()}`, cantidad: quantity } });
        return;
      }

      if (method === 'GET' && path === '/storage/bucket') {
        await route.fulfill({ json: storageBucket });
        return;
      }

      if (method === 'GET' && path === '/storage/objetos') {
        await route.fulfill({
          json: {
            items: storageObjects,
            total: storageObjects.length,
            pagina: 1,
            limite: 20,
            paginas: 1,
          },
        });
        return;
      }

      if (method === 'POST' && path === '/storage/subidas') {
        const payload = request.postDataJSON() as {
          nombre?: string;
          content_type?: string;
          tamano_bytes?: number;
          carpeta?: string;
          descripcion?: string;
        } | null;
        await route.fulfill({
          status: 201,
          json: {
            objeto_id: 'objeto-3',
            bucket: storageBucket.bucket,
            objeto: 'productos/objeto-3/nuevo.png',
            url_subida: '/api/v2/storage/subida-mock',
            metodo: 'PUT',
            headers: { 'Content-Type': payload?.content_type ?? 'image/png' },
            expira_en: '2026-10-23T10:10:00.000Z',
            max_bytes: 10485760,
          },
        });
        return;
      }

      if (method === 'PUT' && path === '/storage/subida-mock') {
        await route.fulfill({ status: 200, body: '' });
        return;
      }

      if (method === 'POST' && /^\/storage\/objetos\/[^/]+\/confirmar$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        let object = storageObjects.find((candidate) => candidate.id === id);
        if (!object && id === 'objeto-3') {
          object = {
            id: 'objeto-3',
            tenant_id: 'empresa-demo',
            bucket: storageBucket.bucket,
            objeto: 'productos/objeto-3/nuevo.png',
            nombre: 'nuevo.png',
            content_type: 'image/png',
            carpeta: 'productos',
            descripcion: 'Subido en E2E',
            etiquetas: {},
            tamano_bytes: 4,
            etag: 'etag-3',
            estado: 'activo',
            subido_por: 'user-1',
            creado_en: '2026-10-23T10:00:00.000Z',
            confirmado_en: '2026-10-23T10:01:00.000Z',
            eliminado_en: null,
          };
          storageObjects.push(object);
          syncStorageBucket();
        }
        if (!object) {
          await route.fulfill({ status: 404, json: { mensaje: 'Objeto no encontrado.' } });
          return;
        }
        await route.fulfill({ json: object });
        return;
      }

      if (method === 'DELETE' && /^\/storage\/objetos\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const index = storageObjects.findIndex((candidate) => candidate.id === id);
        if (index >= 0) {
          storageObjects.splice(index, 1);
          syncStorageBucket();
        }
        await route.fulfill({ status: 204, body: '' });
        return;
      }

      if (method === 'GET' && /^\/storage\/objetos\/[^/]+\/descarga$/.test(path)) {
        await route.fulfill({
          json: {
            url_descarga: 'https://minio.test/t-empresa-demo/objeto-1',
            expira_en: '2026-10-23T10:10:00.000Z',
            nombre: 'foto.png',
            content_type: 'image/png',
            tamano_bytes: 204800,
          },
        });
        return;
      }

      if (method === 'GET' && path === '/admin/storage/tenants') {
        await route.fulfill({
          json: {
            items: almacenamiento,
            total: almacenamiento.length,
            pagina: 1,
            limite: 20,
            paginas: 1,
          },
        });
        return;
      }

      if (method === 'PATCH' && /^\/admin\/storage\/tenants\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[4]);
        const payload = request.postDataJSON() as {
          cuota_bytes?: number;
          estado?: 'activo' | 'suspendido';
        } | null;
        const tenant = almacenamiento.find((candidate) => candidate.tenant_id === id);
        if (!tenant) {
          await route.fulfill({ status: 404, json: { mensaje: 'Tenant no encontrado.' } });
          return;
        }
        if (payload?.cuota_bytes !== undefined) tenant.cuota_bytes = payload.cuota_bytes;
        if (payload?.estado !== undefined) tenant.estado = payload.estado;
        tenant.disponible_bytes = Math.max(0, tenant.cuota_bytes - tenant.usado_bytes);
        tenant.actualizado_en = '2026-10-22T11:00:00.000Z';
        await route.fulfill({ json: tenant });
        return;
      }

      if (method === 'POST' && /^\/admin\/storage\/tenants\/[^/]+\/recalcular$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[4]);
        const tenant = almacenamiento.find((candidate) => candidate.tenant_id === id);
        if (!tenant) {
          await route.fulfill({ status: 404, json: { mensaje: 'Tenant no encontrado.' } });
          return;
        }
        tenant.disponible_bytes = Math.max(0, tenant.cuota_bytes - tenant.usado_bytes);
        tenant.actualizado_en = '2026-10-22T11:00:00.000Z';
        await route.fulfill({ json: tenant });
        return;
      }

      if (method === 'GET' && path === '/catalog/listas-precio') {
        await route.fulfill({ json: { data: priceLists } });
        return;
      }

      if (method === 'POST' && path === '/catalog/listas-precio') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const lista = {
          id: `pl-${Date.now()}`,
          empresa_id: 'empresa-demo',
          codigo: String(payload?.['codigo'] ?? ''),
          nombre: String(payload?.['nombre'] ?? 'Lista'),
          descripcion: String(payload?.['descripcion'] ?? ''),
          moneda: String(payload?.['moneda'] ?? 'NIO'),
          segmento_codigo: String(payload?.['segmento_codigo'] ?? ''),
          predeterminada: Boolean(payload?.['predeterminada']),
          activo: true,
          creado_en: '2026-10-21T10:00:00.000Z',
          actualizado_en: '2026-10-21T10:00:00.000Z',
        };
        priceLists.unshift(lista);
        await route.fulfill({ status: 201, json: { data: lista } });
        return;
      }

      if (method === 'PATCH' && /^\/catalog\/listas-precio\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const lista = priceLists.find((candidate) => candidate['id'] === id);
        if (!lista) {
          await route.fulfill({ status: 404, json: { mensaje: 'Lista no encontrada.' } });
          return;
        }
        for (const key of ['codigo', 'nombre', 'descripcion', 'moneda', 'segmento_codigo']) {
          if (payload?.[key] !== undefined) lista[key] = String(payload[key]);
        }
        if (payload?.['predeterminada'] !== undefined)
          lista['predeterminada'] = Boolean(payload['predeterminada']);
        if (payload?.['activo'] !== undefined) lista['activo'] = Boolean(payload['activo']);
        lista['actualizado_en'] = '2026-10-21T10:30:00.000Z';
        await route.fulfill({ json: { data: lista } });
        return;
      }

      if (method === 'GET' && /^\/catalog\/listas-precio\/[^/]+\/precios$/.test(path)) {
        const listId = decodeURIComponent(path.split('/')[3]);
        await route.fulfill({
          json: { data: priceItems.filter((item) => item['lista_id'] === listId) },
        });
        return;
      }

      if (method === 'POST' && /^\/catalog\/listas-precio\/[^/]+\/precios$/.test(path)) {
        const listId = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const item = {
          id: `pi-${Date.now()}`,
          empresa_id: 'empresa-demo',
          lista_id: listId,
          item_id: String(payload?.['item_id'] ?? ''),
          desde_cantidad: Number(payload?.['desde_cantidad'] ?? 1),
          hasta_cantidad:
            payload?.['hasta_cantidad'] === null || payload?.['hasta_cantidad'] === undefined
              ? null
              : Number(payload['hasta_cantidad']),
          precio_cents: Number(payload?.['precio_cents'] ?? 0),
          creado_en: '2026-10-21T10:00:00.000Z',
          actualizado_en: '2026-10-21T10:00:00.000Z',
        };
        priceItems.unshift(item);
        await route.fulfill({ status: 201, json: { data: item } });
        return;
      }

      if (method === 'PATCH' && /^\/catalog\/listas-precio\/[^/]+\/precios\/[^/]+$/.test(path)) {
        const priceId = decodeURIComponent(path.split('/')[5]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const item = priceItems.find((candidate) => candidate['id'] === priceId);
        if (!item) {
          await route.fulfill({ status: 404, json: { mensaje: 'Precio no encontrado.' } });
          return;
        }
        if (payload?.['desde_cantidad'] !== undefined)
          item['desde_cantidad'] = Number(payload['desde_cantidad']);
        if (payload?.['hasta_cantidad'] !== undefined)
          item['hasta_cantidad'] =
            payload['hasta_cantidad'] === null ? null : Number(payload['hasta_cantidad']);
        if (payload?.['precio_cents'] !== undefined)
          item['precio_cents'] = Number(payload['precio_cents']);
        item['actualizado_en'] = '2026-10-21T10:30:00.000Z';
        await route.fulfill({ json: { data: item } });
        return;
      }

      if (method === 'DELETE' && /^\/catalog\/listas-precio\/[^/]+\/precios\/[^/]+$/.test(path)) {
        const priceId = decodeURIComponent(path.split('/')[5]);
        const index = priceItems.findIndex((candidate) => candidate['id'] === priceId);
        if (index >= 0) priceItems.splice(index, 1);
        await route.fulfill({ status: 204, body: '' });
        return;
      }

      if (method === 'GET' && /^\/catalog\/items\/[^/]+\/tarifas$/.test(path)) {
        const itemId = decodeURIComponent(path.split('/')[3]);
        await route.fulfill({
          json: { data: tariffs.filter((tariff) => tariff['item_id'] === itemId) },
        });
        return;
      }

      if (method === 'POST' && /^\/catalog\/items\/[^/]+\/tarifas$/.test(path)) {
        const itemId = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const tarifa = {
          id: `t-${Date.now()}`,
          empresa_id: 'empresa-demo',
          item_id: itemId,
          desde: String(payload?.['desde'] ?? ''),
          hasta: String(payload?.['hasta'] ?? ''),
          precio_cents: Number(payload?.['precio_cents'] ?? 0),
          creado_en: '2026-10-21T10:00:00.000Z',
          actualizado_en: '2026-10-21T10:00:00.000Z',
        };
        tariffs.unshift(tarifa);
        await route.fulfill({ status: 201, json: { data: tarifa } });
        return;
      }

      if (method === 'PATCH' && /^\/catalog\/items\/[^/]+\/tarifas\/[^/]+$/.test(path)) {
        const tariffId = decodeURIComponent(path.split('/')[5]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const tarifa = tariffs.find((candidate) => candidate['id'] === tariffId);
        if (!tarifa) {
          await route.fulfill({ status: 404, json: { mensaje: 'Tarifa no encontrada.' } });
          return;
        }
        if (payload?.['desde'] !== undefined) tarifa['desde'] = String(payload['desde']);
        if (payload?.['hasta'] !== undefined) tarifa['hasta'] = String(payload['hasta']);
        if (payload?.['precio_cents'] !== undefined)
          tarifa['precio_cents'] = Number(payload['precio_cents']);
        tarifa['actualizado_en'] = '2026-10-21T10:30:00.000Z';
        await route.fulfill({ json: { data: tarifa } });
        return;
      }

      if (method === 'DELETE' && /^\/catalog\/items\/[^/]+\/tarifas\/[^/]+$/.test(path)) {
        const tariffId = decodeURIComponent(path.split('/')[5]);
        const index = tariffs.findIndex((candidate) => candidate['id'] === tariffId);
        if (index >= 0) tariffs.splice(index, 1);
        await route.fulfill({ status: 204, body: '' });
        return;
      }

      if (method === 'GET' && /^\/catalog\/items\/[^/]+\/escalas$/.test(path)) {
        const itemId = decodeURIComponent(path.split('/')[3]);
        await route.fulfill({
          json: { data: scales.filter((scale) => scale['item_id'] === itemId) },
        });
        return;
      }

      if (method === 'POST' && /^\/catalog\/items\/[^/]+\/escalas$/.test(path)) {
        const itemId = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const escala = {
          id: `s-${Date.now()}`,
          empresa_id: 'empresa-demo',
          item_id: itemId,
          desde_cantidad: Number(payload?.['desde_cantidad'] ?? 1),
          hasta_cantidad:
            payload?.['hasta_cantidad'] === null || payload?.['hasta_cantidad'] === undefined
              ? null
              : Number(payload['hasta_cantidad']),
          precio_cents: Number(payload?.['precio_cents'] ?? 0),
          creado_en: '2026-10-21T10:00:00.000Z',
          actualizado_en: '2026-10-21T10:00:00.000Z',
        };
        scales.unshift(escala);
        await route.fulfill({ status: 201, json: { data: escala } });
        return;
      }

      if (method === 'PATCH' && /^\/catalog\/items\/[^/]+\/escalas\/[^/]+$/.test(path)) {
        const scaleId = decodeURIComponent(path.split('/')[5]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const escala = scales.find((candidate) => candidate['id'] === scaleId);
        if (!escala) {
          await route.fulfill({ status: 404, json: { mensaje: 'Escala no encontrada.' } });
          return;
        }
        if (payload?.['desde_cantidad'] !== undefined)
          escala['desde_cantidad'] = Number(payload['desde_cantidad']);
        if (payload?.['hasta_cantidad'] !== undefined)
          escala['hasta_cantidad'] =
            payload['hasta_cantidad'] === null ? null : Number(payload['hasta_cantidad']);
        if (payload?.['precio_cents'] !== undefined)
          escala['precio_cents'] = Number(payload['precio_cents']);
        escala['actualizado_en'] = '2026-10-21T10:30:00.000Z';
        await route.fulfill({ json: { data: escala } });
        return;
      }

      if (method === 'DELETE' && /^\/catalog\/items\/[^/]+\/escalas\/[^/]+$/.test(path)) {
        const scaleId = decodeURIComponent(path.split('/')[5]);
        const index = scales.findIndex((candidate) => candidate['id'] === scaleId);
        if (index >= 0) scales.splice(index, 1);
        await route.fulfill({ status: 204, body: '' });
        return;
      }

      if (method === 'GET' && path === '/catalog/items/atributos/esquemas') {
        await route.fulfill({ json: { data: attributeSchemas } });
        return;
      }

      if (method === 'POST' && path === '/catalog/items/atributos/esquemas') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const schema = {
          id: `as-${Date.now()}`,
          empresa_id: 'empresa-demo',
          tipo: String(payload?.['tipo'] ?? 'producto'),
          categoria: String(payload?.['categoria'] ?? ''),
          version: 1,
          activo: true,
          esquema: payload?.['esquema'] ?? {},
        };
        attributeSchemas.unshift(schema);
        await route.fulfill({ status: 201, json: { data: schema } });
        return;
      }

      if (method === 'GET' && /^\/catalog\/items\/[^/]+\/series$/.test(path)) {
        const itemId = decodeURIComponent(path.split('/')[3]);
        await route.fulfill({
          json: { data: serials.filter((unit) => unit['item_id'] === itemId) },
        });
        return;
      }

      if (method === 'POST' && /^\/catalog\/items\/[^/]+\/series$/.test(path)) {
        const itemId = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const unit = {
          id: `su-${Date.now()}`,
          empresa_id: 'empresa-demo',
          item_id: itemId,
          ubicacion_id: payload?.['ubicacion_id'] ?? null,
          serial: String(payload?.['serial'] ?? ''),
          imei: String(payload?.['imei'] ?? ''),
          estado: 'disponible',
          metadata: payload?.['metadata'] ?? {},
          creado_en: '2026-10-21T10:00:00.000Z',
          actualizado_en: '2026-10-21T10:00:00.000Z',
        };
        serials.unshift(unit);
        await route.fulfill({ status: 201, json: { data: unit } });
        return;
      }

      if (method === 'PATCH' && /^\/catalog\/series\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const unit = serials.find((candidate) => candidate['id'] === id);
        if (!unit) {
          await route.fulfill({ status: 404, json: { mensaje: 'Serie no encontrada.' } });
          return;
        }
        for (const key of ['serial', 'imei', 'ubicacion_id', 'estado']) {
          if (payload?.[key] !== undefined) unit[key] = payload[key];
        }
        unit['actualizado_en'] = '2026-10-21T10:30:00.000Z';
        await route.fulfill({ json: { data: unit } });
        return;
      }

      if (method === 'PATCH' && /^\/catalog\/items\/[^/]+\/serializacion$/.test(path)) {
        const itemId = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        await route.fulfill({
          json: { data: { item_id: itemId, track_serial: payload?.['activo'] === true } },
        });
        return;
      }

      if (method === 'GET' && path === '/catalog/cupones') {
        await route.fulfill({ json: { data: coupons } });
        return;
      }

      if (method === 'POST' && path === '/catalog/cupones') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const cupon = {
          id: `co-${Date.now()}`,
          empresa_id: 'empresa-demo',
          codigo: String(payload?.['codigo'] ?? ''),
          nombre: String(payload?.['nombre'] ?? 'Cupón'),
          tipo: String(payload?.['tipo'] ?? 'porcentaje'),
          valor: Number(payload?.['valor'] ?? 0),
          minimo_compra_cents: Number(payload?.['minimo_compra_cents'] ?? 0),
          maximo_descuento_cents:
            payload?.['maximo_descuento_cents'] === null ||
            payload?.['maximo_descuento_cents'] === undefined
              ? null
              : Number(payload['maximo_descuento_cents']),
          usos_maximos:
            payload?.['usos_maximos'] === null || payload?.['usos_maximos'] === undefined
              ? null
              : Number(payload['usos_maximos']),
          usos_actuales: 0,
          fecha_desde: String(payload?.['fecha_desde'] ?? ''),
          fecha_hasta: String(payload?.['fecha_hasta'] ?? ''),
          activo: payload?.['activo'] !== false,
          creado_en: '2026-10-21T10:00:00.000Z',
          actualizado_en: '2026-10-21T10:00:00.000Z',
        };
        coupons.unshift(cupon);
        await route.fulfill({ status: 201, json: { data: cupon } });
        return;
      }

      if (method === 'PATCH' && /^\/catalog\/cupones\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const cupon = coupons.find((candidate) => candidate['id'] === id);
        if (!cupon) {
          await route.fulfill({ status: 404, json: { mensaje: 'Cupón no encontrado.' } });
          return;
        }
        for (const key of ['codigo', 'nombre', 'tipo', 'fecha_desde', 'fecha_hasta']) {
          if (payload?.[key] !== undefined) cupon[key] = String(payload[key]);
        }
        for (const key of [
          'valor',
          'minimo_compra_cents',
          'maximo_descuento_cents',
          'usos_maximos',
        ]) {
          if (payload?.[key] !== undefined)
            cupon[key] = payload[key] === null ? null : Number(payload[key]);
        }
        if (payload?.['activo'] !== undefined) cupon['activo'] = Boolean(payload['activo']);
        cupon['actualizado_en'] = '2026-10-21T10:30:00.000Z';
        await route.fulfill({ json: { data: cupon } });
        return;
      }

      if (method === 'DELETE' && /^\/catalog\/cupones\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const index = coupons.findIndex((candidate) => candidate['id'] === id);
        if (index >= 0) coupons.splice(index, 1);
        await route.fulfill({ status: 204, body: '' });
        return;
      }

      if (method === 'GET' && path === '/catalog/items') {
        const tipo = url.searchParams.get('tipo');
        const q = (url.searchParams.get('q') ?? '').toLowerCase();
        const categoria = url.searchParams.get('categoria');
        const base = tipo === 'servicio' ? servicios : catalogo;
        const items = base.filter(
          (item) =>
            (!q ||
              item.nombre.toLowerCase().includes(q) ||
              ('sku' in item ? item.sku : item.codigo).toLowerCase().includes(q)) &&
            (!categoria || item.categoria === categoria),
        );
        await route.fulfill({
          json: { items, total: items.length, pagina: 1, limite: items.length, paginas: 1 },
        });
        return;
      }

      if (method === 'GET' && /^\/catalog\/items\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const item = [...catalogo, ...servicios].find((candidate) => candidate.id === id);
        await route.fulfill(
          item ? { json: item } : { status: 404, json: { mensaje: 'Producto no encontrado.' } },
        );
        return;
      }

      if (method === 'POST' && path === '/catalog/items/importar') {
        const payload = request.postDataJSON() as { filas?: Array<Record<string, unknown>> } | null;
        const filas = Array.isArray(payload?.filas) ? payload.filas : [];
        for (const fila of filas) {
          const stock = Number(fila?.['stock'] ?? 0);
          catalogo.unshift({
            id: `p-imp-${Date.now()}-${catalogo.length}`,
            empresa_id: 'empresa-demo',
            sku: String(fila?.['sku'] ?? ''),
            nombre: String(fila?.['nombre'] ?? 'Producto'),
            descripcion: String(fila?.['descripcion'] ?? ''),
            categoria: String(fila?.['categoria'] ?? ''),
            precio_base: Number(fila?.['precio_base'] ?? 0),
            stock,
            estado: stock > 0 ? 'disponible' : 'agotado',
            estado_operativo: 'activo',
            costo: String(fila?.['costo'] ?? '0.00'),
            marca: String(fila?.['marca'] ?? ''),
            codigo_barras: String(fila?.['codigo_barras'] ?? ''),
            unidad: String(fila?.['unidad'] ?? 'Unidad (u)'),
            permite_fracciones: false,
            unidad_compra: 'Igual que la de venta',
            contenido_cantidad: 0,
            contenido_unidad: 'Sin contenido',
            tipo_precio: 'fijo',
            tipo_costo: 'fijo',
            stock_minimo: Number(fila?.['stock_minimo'] ?? 0),
            stock_maximo: null,
            garantia_meses: null,
            es_materia_prima: Boolean(fila?.['es_materia_prima']),
            ubicacion: String(fila?.['ubicacion'] ?? ''),
            creado_en: '2026-10-21T12:00:00.000Z',
            actualizado_en: '2026-10-21T12:00:00.000Z',
          });
        }
        await route.fulfill({
          json: { importados: filas.length, omitidos: 0, errores: [] },
        });
        return;
      }

      if (method === 'POST' && path === '/catalog/items') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        if (String(payload?.['tipo'] ?? 'producto') === 'servicio') {
          const servicio: ServicioFixture = {
            id: `s-${Date.now()}`,
            empresa_id: 'empresa-demo',
            codigo: String(payload?.['codigo'] ?? ''),
            nombre: String(payload?.['nombre'] ?? 'Servicio'),
            descripcion: String(payload?.['descripcion'] ?? ''),
            categoria: String(payload?.['categoria'] ?? ''),
            marca: String(payload?.['marca'] ?? ''),
            codigo_barras: String(payload?.['codigo_barras'] ?? ''),
            precio: String(payload?.['precio'] ?? '0'),
            costo: String(payload?.['costo'] ?? '0'),
            unidad: String(payload?.['unidad'] ?? 'Hora (h)'),
            duracion_minutos: Number(payload?.['duration_minutes'] ?? 1),
            estado: String(payload?.['estado'] ?? 'activo'),
            creado_en: '2026-10-21T12:00:00.000Z',
            actualizado_en: '2026-10-21T12:00:00.000Z',
          };
          servicios.unshift(servicio);
          await route.fulfill({ status: 201, json: servicio });
          return;
        }
        const precio = Number(payload?.['precio'] ?? payload?.['precio_base'] ?? 0);
        const stock = Number(payload?.['stock'] ?? 0);
        const producto: CatalogoProductoFixture = {
          id: `p-${Date.now()}`,
          empresa_id: 'empresa-demo',
          sku: String(payload?.['codigo'] ?? payload?.['sku'] ?? ''),
          nombre: String(payload?.['nombre'] ?? 'Producto'),
          descripcion: String(payload?.['descripcion'] ?? ''),
          categoria: String(payload?.['categoria'] ?? ''),
          precio_base: precio,
          stock,
          estado: stock > 0 ? 'disponible' : 'agotado',
          estado_operativo: String(payload?.['estado_operativo'] ?? 'activo'),
          costo: String(payload?.['costo'] ?? '0.00'),
          marca: String(payload?.['marca'] ?? ''),
          codigo_barras: String(payload?.['codigo_barras'] ?? ''),
          unidad: String(payload?.['unidad'] ?? 'Unidad (u)'),
          permite_fracciones: Boolean(payload?.['permite_fracciones']),
          unidad_compra: String(payload?.['unidad_compra'] ?? 'Igual que la de venta'),
          contenido_cantidad: Number(payload?.['contenido_cantidad'] ?? 0),
          contenido_unidad: String(payload?.['contenido_unidad'] ?? 'Sin contenido'),
          tipo_precio: String(payload?.['tipo_precio'] ?? 'fijo'),
          tipo_costo: String(payload?.['tipo_costo'] ?? 'fijo'),
          stock_minimo: Number(payload?.['stock_minimo'] ?? 0),
          stock_maximo:
            payload?.['stock_maximo'] === null || payload?.['stock_maximo'] === undefined
              ? null
              : Number(payload['stock_maximo']),
          garantia_meses:
            payload?.['garantia_meses'] === null || payload?.['garantia_meses'] === undefined
              ? null
              : Number(payload['garantia_meses']),
          es_materia_prima: Boolean(payload?.['es_materia_prima']),
          ubicacion: String(payload?.['ubicacion'] ?? ''),
          creado_en: '2026-10-21T12:00:00.000Z',
          actualizado_en: '2026-10-21T12:00:00.000Z',
        };
        catalogo.unshift(producto);
        await route.fulfill({ status: 201, json: producto });
        return;
      }

      if (method === 'PATCH' && /^\/catalog\/items\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const servicio = servicios.find((candidate) => candidate.id === id);
        if (servicio) {
          if (payload?.['nombre'] !== undefined) servicio.nombre = String(payload['nombre']);
          if (payload?.['descripcion'] !== undefined)
            servicio.descripcion = String(payload['descripcion']);
          if (payload?.['categoria'] !== undefined)
            servicio.categoria = String(payload['categoria']);
          if (payload?.['precio'] !== undefined) servicio.precio = String(payload['precio']);
          if (payload?.['costo'] !== undefined) servicio.costo = String(payload['costo']);
          if (payload?.['unidad'] !== undefined) servicio.unidad = String(payload['unidad']);
          if (payload?.['duration_minutes'] !== undefined)
            servicio.duracion_minutos = Number(payload['duration_minutes']);
          if (payload?.['estado'] !== undefined) servicio.estado = String(payload['estado']);
          servicio.actualizado_en = '2026-10-21T12:30:00.000Z';
          await route.fulfill({ json: servicio });
          return;
        }

        const producto = catalogo.find((candidate) => candidate.id === id);
        if (!producto) {
          await route.fulfill({ status: 404, json: { mensaje: 'Producto no encontrado.' } });
          return;
        }
        if (payload?.['nombre'] !== undefined) producto.nombre = String(payload['nombre']);
        if (payload?.['descripcion'] !== undefined)
          producto.descripcion = String(payload['descripcion']);
        if (payload?.['categoria'] !== undefined) producto.categoria = String(payload['categoria']);
        if (payload?.['precio'] !== undefined) producto.precio_base = Number(payload['precio']);
        if (payload?.['precio_base'] !== undefined)
          producto.precio_base = Number(payload['precio_base']);
        if (payload?.['stock'] !== undefined) producto.stock = Number(payload['stock']);
        if (payload?.['estado_operativo'] !== undefined)
          producto.estado_operativo = String(payload['estado_operativo']);
        if (payload?.['atributos'] !== undefined)
          (producto as unknown as Record<string, unknown>)['atributos'] = payload['atributos'];
        producto.estado = producto.stock > 0 ? 'disponible' : 'agotado';
        producto.actualizado_en = '2026-10-21T12:30:00.000Z';
        await route.fulfill({ json: producto });
        return;
      }

      if (method === 'DELETE' && /^\/catalog\/items\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const serviceIndex = servicios.findIndex((candidate) => candidate.id === id);
        if (serviceIndex >= 0) {
          servicios.splice(serviceIndex, 1);
        } else {
          const productIndex = catalogo.findIndex((candidate) => candidate.id === id);
          if (productIndex >= 0) catalogo.splice(productIndex, 1);
        }
        await route.fulfill({ status: 204, body: '' });
        return;
      }

      if (method === 'GET' && path === '/catalog/productos') {
        await route.fulfill({
          json: {
            items: catalogo,
            total: catalogo.length,
            pagina: 1,
            limite: 20,
            paginas: 1,
          },
        });
        return;
      }

      if (method === 'POST' && path === '/catalog/productos') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const producto: CatalogoProductoFixture = {
          id: `p-${Date.now()}`,
          empresa_id: 'empresa-demo',
          sku: String(payload?.['sku'] ?? ''),
          nombre: String(payload?.['nombre'] ?? 'Producto'),
          descripcion: String(payload?.['descripcion'] ?? ''),
          categoria: String(payload?.['categoria'] ?? ''),
          precio_base: Number(payload?.['precio_base'] ?? 0),
          stock: Number(payload?.['stock'] ?? 0),
          estado: Number(payload?.['stock'] ?? 0) > 0 ? 'disponible' : 'agotado',
          estado_operativo: String(payload?.['estado_operativo'] ?? 'activo'),
          costo: String(payload?.['costo'] ?? '0.00'),
          marca: String(payload?.['marca'] ?? ''),
          codigo_barras: String(payload?.['codigo_barras'] ?? ''),
          unidad: String(payload?.['unidad'] ?? 'Unidad (u)'),
          permite_fracciones: Boolean(payload?.['permite_fracciones']),
          unidad_compra: String(payload?.['unidad_compra'] ?? 'Igual que la de venta'),
          contenido_cantidad: Number(payload?.['contenido_cantidad'] ?? 0),
          contenido_unidad: String(payload?.['contenido_unidad'] ?? 'Sin contenido'),
          tipo_precio: String(payload?.['tipo_precio'] ?? 'fijo'),
          tipo_costo: String(payload?.['tipo_costo'] ?? 'fijo'),
          stock_minimo: Number(payload?.['stock_minimo'] ?? 0),
          stock_maximo:
            payload?.['stock_maximo'] === null || payload?.['stock_maximo'] === undefined
              ? null
              : Number(payload['stock_maximo']),
          garantia_meses:
            payload?.['garantia_meses'] === null || payload?.['garantia_meses'] === undefined
              ? null
              : Number(payload['garantia_meses']),
          es_materia_prima: Boolean(payload?.['es_materia_prima']),
          ubicacion: String(payload?.['ubicacion'] ?? ''),
          creado_en: '2026-10-21T12:00:00.000Z',
          actualizado_en: '2026-10-21T12:00:00.000Z',
        };
        catalogo.unshift(producto);
        await route.fulfill({ status: 201, json: producto });
        return;
      }

      if (method === 'PATCH' && /^\/catalog\/productos\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const producto = catalogo.find((candidate) => candidate.id === id);
        if (!producto) {
          await route.fulfill({ status: 404, json: { mensaje: 'Producto no encontrado.' } });
          return;
        }
        if (payload?.['nombre'] !== undefined) producto.nombre = String(payload['nombre']);
        if (payload?.['descripcion'] !== undefined)
          producto.descripcion = String(payload['descripcion']);
        if (payload?.['categoria'] !== undefined) producto.categoria = String(payload['categoria']);
        if (payload?.['precio_base'] !== undefined)
          producto.precio_base = Number(payload['precio_base']);
        if (payload?.['stock'] !== undefined) {
          producto.stock = Number(payload['stock']);
          producto.estado = producto.stock > 0 ? 'disponible' : 'agotado';
        }
        const metadataKeys = [
          'estado_operativo',
          'costo',
          'marca',
          'codigo_barras',
          'unidad',
          'permite_fracciones',
          'unidad_compra',
          'contenido_cantidad',
          'contenido_unidad',
          'tipo_precio',
          'tipo_costo',
          'stock_minimo',
          'stock_maximo',
          'garantia_meses',
          'es_materia_prima',
          'ubicacion',
        ] as const;
        for (const key of metadataKeys) {
          if (payload?.[key] !== undefined) {
            (producto as unknown as Record<string, unknown>)[key] = payload[key];
          }
        }
        producto.actualizado_en = '2026-10-21T12:30:00.000Z';
        await route.fulfill({ json: producto });
        return;
      }

      if (method === 'GET' && path === '/catalog/servicios') {
        await route.fulfill({ json: { items: servicios } });
        return;
      }

      if (method === 'POST' && path === '/catalog/servicios') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        if (
          servicios.some(
            (item) => item.codigo.toUpperCase() === String(payload?.['codigo'] ?? '').toUpperCase(),
          )
        ) {
          await route.fulfill({
            status: 409,
            json: { mensaje: 'Ya existe un servicio con ese código.' },
          });
          return;
        }
        const servicio: ServicioFixture = {
          id: `srv-${Date.now()}`,
          empresa_id: 'empresa-demo',
          codigo: String(payload?.['codigo'] ?? '').toUpperCase(),
          nombre: String(payload?.['nombre'] ?? 'Servicio'),
          descripcion: String(payload?.['descripcion'] ?? ''),
          categoria: String(payload?.['categoria'] ?? ''),
          marca: String(payload?.['marca'] ?? ''),
          codigo_barras: String(payload?.['codigo_barras'] ?? ''),
          precio: String(payload?.['precio'] ?? '0.00'),
          costo: String(payload?.['costo'] ?? '0.00'),
          unidad: String(payload?.['unidad'] ?? 'Hora (h)'),
          duracion_minutos: Number(payload?.['duracion_minutos'] ?? 60),
          estado: String(payload?.['estado'] ?? 'activo'),
          creado_en: '2026-10-23T10:00:00.000Z',
          actualizado_en: '2026-10-23T10:00:00.000Z',
        };
        servicios.unshift(servicio);
        await route.fulfill({ status: 201, json: servicio });
        return;
      }

      if (method === 'PATCH' && /^\/catalog\/servicios\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const servicio = servicios.find((item) => item.id === id);
        if (!servicio) {
          await route.fulfill({ status: 404, json: { mensaje: 'Servicio no encontrado.' } });
          return;
        }
        if (payload?.['nombre'] !== undefined) servicio.nombre = String(payload['nombre']);
        if (payload?.['descripcion'] !== undefined)
          servicio.descripcion = String(payload['descripcion']);
        if (payload?.['categoria'] !== undefined) servicio.categoria = String(payload['categoria']);
        if (payload?.['marca'] !== undefined) servicio.marca = String(payload['marca']);
        if (payload?.['codigo_barras'] !== undefined)
          servicio.codigo_barras = String(payload['codigo_barras']);
        if (payload?.['precio'] !== undefined) servicio.precio = String(payload['precio']);
        if (payload?.['costo'] !== undefined) servicio.costo = String(payload['costo']);
        if (payload?.['unidad'] !== undefined) servicio.unidad = String(payload['unidad']);
        if (payload?.['duracion_minutos'] !== undefined)
          servicio.duracion_minutos = Number(payload['duracion_minutos']);
        if (payload?.['estado'] !== undefined) servicio.estado = String(payload['estado']);
        servicio.actualizado_en = '2026-10-23T10:30:00.000Z';
        await route.fulfill({ json: servicio });
        return;
      }

      if (method === 'DELETE' && /^\/catalog\/servicios\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const index = servicios.findIndex((item) => item.id === id);
        if (index < 0) {
          await route.fulfill({ status: 404, json: { mensaje: 'Servicio no encontrado.' } });
          return;
        }
        servicios.splice(index, 1);
        await route.fulfill({ status: 204, body: '' });
        return;
      }

      if (method === 'GET' && path === '/catalog/configuracion-inventario') {
        await route.fulfill({ json: catalogSettings });
        return;
      }

      if (method === 'PUT' && path === '/catalog/configuracion-inventario') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        Object.assign(catalogSettings, payload, { actualizado_en: '2026-10-30T10:00:00.000Z' });
        await route.fulfill({ json: catalogSettings });
        return;
      }

      if (method === 'GET' && path === '/catalog/combos') {
        await route.fulfill({
          json: { items: combos, total: combos.length, pagina: 1, limite: 100, paginas: 1 },
        });
        return;
      }

      if (method === 'POST' && path === '/catalog/combos') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const componentes = Array.isArray(payload?.['componentes'])
          ? (payload['componentes'] as Array<Record<string, unknown>>)
          : [];
        const componentesDetalle = componentes.map((componente) => {
          const sku = String(componente['sku'] ?? '');
          const product = catalogo.find((item) => item.sku === sku);
          const cantidad = Number(componente['cantidad'] ?? 1);
          const costoUnitario = Number(product?.costo ?? 0);
          return {
            producto_id: product?.id ?? null,
            sku,
            nombre: product?.nombre ?? sku,
            cantidad,
            costo_unitario: costoUnitario.toFixed(2),
            subtotal: (costoUnitario * cantidad).toFixed(2),
          };
        });
        const costoTotal = componentesDetalle.reduce(
          (sum, component) => sum + Number(component.subtotal),
          0,
        );
        const precio = Number(payload?.['precio'] ?? 0);
        const combo = {
          id: `combo-${Date.now()}`,
          empresa_id: 'empresa-demo',
          sku: String(payload?.['sku'] ?? ''),
          nombre: String(payload?.['nombre'] ?? 'Combo'),
          descripcion: String(payload?.['descripcion'] ?? ''),
          codigo_barras: String(payload?.['codigo_barras'] ?? ''),
          precio: precio.toFixed(2),
          costo_total: costoTotal.toFixed(2),
          margen: precio > 0 ? Math.round(((precio - costoTotal) / precio) * 1000) / 10 : 0,
          estado: String(payload?.['estado'] ?? 'activo'),
          componentes: componentesDetalle,
          creado_en: '2026-10-30T10:00:00.000Z',
          actualizado_en: '2026-10-30T10:00:00.000Z',
        };
        combos.unshift(combo);
        await route.fulfill({ status: 201, json: combo });
        return;
      }

      if (method === 'PATCH' && /^\/catalog\/combos\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const combo = combos.find((item) => item['id'] === id);
        if (!combo) {
          await route.fulfill({ status: 404, json: { mensaje: 'Combo no encontrado.' } });
          return;
        }
        for (const key of ['nombre', 'descripcion', 'codigo_barras', 'precio', 'estado']) {
          if (payload?.[key] !== undefined) combo[key] = payload[key];
        }
        combo['actualizado_en'] = '2026-10-30T10:30:00.000Z';
        await route.fulfill({ json: combo });
        return;
      }

      if (method === 'DELETE' && /^\/catalog\/combos\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const index = combos.findIndex((item) => item['id'] === id);
        if (index < 0) {
          await route.fulfill({ status: 404, json: { mensaje: 'Combo no encontrado.' } });
          return;
        }
        combos.splice(index, 1);
        await route.fulfill({ status: 204, body: '' });
        return;
      }

      if (method === 'GET' && path === '/catalog/promociones') {
        await route.fulfill({
          json: { items: promotions, total: promotions.length, pagina: 1, limite: 100, paginas: 1 },
        });
        return;
      }

      if (method === 'POST' && path === '/catalog/promociones') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const promotion = {
          id: `promo-${Date.now()}`,
          empresa_id: 'empresa-demo',
          nombre: String(payload?.['nombre'] ?? 'Promoción'),
          tipo: String(payload?.['tipo'] ?? '2x1'),
          producto_id: payload?.['producto_id'] ?? null,
          sku: String(payload?.['sku'] ?? ''),
          cantidad_requerida: payload?.['cantidad_requerida'] ?? null,
          cantidad_gratis: payload?.['cantidad_gratis'] ?? null,
          descuento_porcentaje: payload?.['descuento_porcentaje'] ?? null,
          fecha_desde: String(payload?.['fecha_desde'] ?? '2026-10-01'),
          fecha_hasta: String(payload?.['fecha_hasta'] ?? '2026-10-31'),
          estado: String(payload?.['estado'] ?? 'activo'),
          creado_en: '2026-10-30T10:00:00.000Z',
          actualizado_en: '2026-10-30T10:00:00.000Z',
        };
        promotions.unshift(promotion);
        await route.fulfill({ status: 201, json: promotion });
        return;
      }

      if (method === 'PATCH' && /^\/catalog\/promociones\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const promotion = promotions.find((item) => item['id'] === id);
        if (!promotion) {
          await route.fulfill({ status: 404, json: { mensaje: 'Promoción no encontrada.' } });
          return;
        }
        Object.assign(promotion, payload, { actualizado_en: '2026-10-30T10:30:00.000Z' });
        await route.fulfill({ json: promotion });
        return;
      }

      if (method === 'DELETE' && /^\/catalog\/promociones\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const index = promotions.findIndex((item) => item['id'] === id);
        if (index < 0) {
          await route.fulfill({ status: 404, json: { mensaje: 'Promoción no encontrada.' } });
          return;
        }
        promotions.splice(index, 1);
        await route.fulfill({ status: 204, body: '' });
        return;
      }

      if (method === 'GET' && path === '/catalog/inventario/movimientos') {
        await route.fulfill({
          json: { items: movements, total: movements.length, pagina: 1, limite: 100, paginas: 1 },
        });
        return;
      }

      if (method === 'POST' && path === '/catalog/inventario/movimientos') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const lineas = Array.isArray(payload?.['lineas'])
          ? (payload['lineas'] as Array<Record<string, unknown>>)
          : [];
        const movement = {
          id: `mov-${Date.now()}`,
          empresa_id: 'empresa-demo',
          tipo: String(payload?.['tipo'] ?? 'entrada'),
          motivo: String(payload?.['motivo'] ?? ''),
          referencia: String(payload?.['referencia'] ?? ''),
          ubicacion_origen: String(payload?.['ubicacion_origen'] ?? ''),
          ubicacion_destino: String(payload?.['ubicacion_destino'] ?? ''),
          lineas: lineas.map((linea) => {
            const product = catalogo.find((item) => item.sku === linea['sku']);
            return {
              producto_id: product?.id ?? null,
              sku: String(linea['sku'] ?? ''),
              nombre: product?.nombre ?? String(linea['sku'] ?? ''),
              cantidad: Number(linea['cantidad'] ?? 0),
            };
          }),
          creado_por: null,
          creado_en: '2026-10-30T10:00:00.000Z',
        };
        movements.unshift(movement);
        await route.fulfill({ status: 201, json: movement });
        return;
      }

      if (method === 'POST' && path === '/catalog/productos/importar') {
        const payload = request.postDataJSON() as { filas?: Array<Record<string, unknown>> } | null;
        const filas = Array.isArray(payload?.filas) ? payload.filas : [];
        let importados = 0;
        let omitidos = 0;
        const errores: string[] = [];
        for (const fila of filas) {
          const sku = String(fila['sku'] ?? '');
          if (catalogo.some((item) => item.sku === sku)) {
            omitidos += 1;
            errores.push(`SKU duplicado: ${sku}`);
            continue;
          }
          const precio = Number(fila['precio_base'] ?? 0);
          const stock = Number(fila['stock'] ?? 0);
          catalogo.unshift({
            id: `p-${Date.now()}-${importados}`,
            empresa_id: 'empresa-demo',
            sku,
            nombre: String(fila['nombre'] ?? sku),
            descripcion: String(fila['descripcion'] ?? ''),
            categoria: String(fila['categoria'] ?? ''),
            precio_base: precio,
            stock,
            estado: stock > 0 ? 'disponible' : 'agotado',
            estado_operativo: 'activo',
            costo: String(fila['costo'] ?? '0.00'),
            marca: String(fila['marca'] ?? ''),
            codigo_barras: String(fila['codigo_barras'] ?? ''),
            unidad: String(fila['unidad'] ?? 'Unidad (u)'),
            permite_fracciones: false,
            unidad_compra: 'Igual que la de venta',
            contenido_cantidad: 0,
            contenido_unidad: 'Sin contenido',
            tipo_precio: 'fijo',
            tipo_costo: 'fijo',
            stock_minimo: Number(fila['stock_minimo'] ?? 0),
            stock_maximo: fila['stock_maximo'] === undefined ? null : fila['stock_maximo'],
            garantia_meses: null,
            es_materia_prima: Boolean(fila['es_materia_prima']),
            ubicacion: String(fila['ubicacion'] ?? ''),
            creado_en: '2026-10-30T10:00:00.000Z',
            actualizado_en: '2026-10-30T10:00:00.000Z',
          });
          importados += 1;
        }
        await route.fulfill({ status: 201, json: { importados, omitidos, errores } });
        return;
      }

      if (method === 'GET' && path === '/catalog/escanear') {
        const code = (url.searchParams.get('codigo') ?? '').trim().toLowerCase();
        const producto = catalogo.find(
          (item) =>
            item.sku.toLowerCase() === code || (item.codigo_barras ?? '').toLowerCase() === code,
        );
        if (producto) {
          await route.fulfill({ json: { tipo: 'producto', producto } });
          return;
        }
        const servicio = servicios.find(
          (item) =>
            item.codigo.toLowerCase() === code || (item.codigo_barras ?? '').toLowerCase() === code,
        );
        if (servicio) {
          await route.fulfill({ json: { tipo: 'servicio', servicio } });
          return;
        }
        await route.fulfill({
          status: 404,
          json: { mensaje: 'No se encontró un producto o servicio con ese código.' },
        });
        return;
      }

      if (method === 'PATCH' && /^\/tiendas\/[^/]+$/.test(path)) {
        const payload = (request.postDataJSON() ?? {}) as Record<string, unknown>;
        for (const key of [
          'nombre',
          'descripcion',
          'correo_contacto',
          'telefono',
          'direccion',
          'ciudad',
          'departamento',
          'pais',
        ]) {
          if (typeof payload[key] === 'string') {
            storefrontOverrides[key] = String(payload[key]).trim();
          }
        }
        for (const key of ['latitud', 'longitud']) {
          if (key in payload) {
            storefrontOverrides[key] = payload[key] === null ? null : Number(payload[key]);
          }
        }
        await route.fulfill({ json: tiendaDemoResponse() });
        return;
      }

      if (method === 'PATCH' && /^\/tiendas\/[^/]+\/slug$/.test(path)) {
        const payload = (request.postDataJSON() ?? {}) as Record<string, unknown>;
        storefrontOverrides['slug'] = String(payload['slug'] ?? '');
        await route.fulfill({ json: tiendaDemoResponse() });
        return;
      }

      if (method === 'PATCH' && /^\/tiendas\/[^/]+\/contenido$/.test(path)) {
        const payload = (request.postDataJSON() ?? {}) as Record<string, unknown>;
        storefrontOverrides['sobre_nosotros'] = String(payload['sobre_nosotros'] ?? '');
        storefrontOverrides['anuncio_texto'] = String(payload['anuncio_texto'] ?? '');
        storefrontOverrides['anuncio_enlace'] = String(payload['anuncio_enlace'] ?? '');
        storefrontOverrides['anuncio_activo'] = payload['anuncio_activo'] === true;
        if (payload['politicas'] && typeof payload['politicas'] === 'object') {
          storefrontOverrides['politicas'] = payload['politicas'];
        }
        if (Array.isArray(payload['redes'])) storefrontOverrides['redes'] = payload['redes'];
        if (Array.isArray(payload['secciones'])) {
          storefrontOverrides['secciones'] = payload['secciones'];
          storefrontOverrides['origen_personalizacion'] = {
            ...((storefrontOverrides['origen_personalizacion'] as Record<string, unknown>) ?? {
              plantilla: 'defecto',
              tema: 'defecto',
            }),
          };
        }
        await route.fulfill({ json: tiendaDemoResponse() });
        return;
      }

      if (method === 'PATCH' && /^\/tiendas\/[^/]+\/personalizacion$/.test(path)) {
        const payload = (request.postDataJSON() ?? {}) as Record<string, unknown>;
        if ('plantilla' in payload) {
          if (payload['plantilla'] === null || payload['plantilla'] === '') {
            delete storefrontOverrides['plantilla'];
          } else {
            storefrontOverrides['plantilla'] = payload['plantilla'];
          }
        }
        if ('tema' in payload) {
          if (payload['tema'] === null) {
            delete storefrontOverrides['tema'];
          } else if (payload['tema'] && typeof payload['tema'] === 'object') {
            storefrontOverrides['tema'] = payload['tema'];
          }
        }
        for (const key of [
          'hero_titulo',
          'hero_subtitulo',
          'hero_cta_texto',
          'hero_cta_url',
          'seo_titulo',
          'seo_descripcion',
          'seo_imagen_objeto_id',
        ]) {
          if (key in payload) storefrontOverrides[key] = payload[key];
        }
        const currentOrigin = (storefrontOverrides['origen_personalizacion'] as
          Record<string, unknown> | undefined) ?? { plantilla: 'defecto', tema: 'defecto' };
        storefrontOverrides['origen_personalizacion'] = {
          plantilla:
            'plantilla' in payload
              ? payload['plantilla']
                ? 'tienda'
                : 'defecto'
              : currentOrigin['plantilla'],
          tema:
            'tema' in payload ? (payload['tema'] ? 'tienda' : 'defecto') : currentOrigin['tema'],
        };
        await route.fulfill({ json: tiendaDemoResponse() });
        return;
      }

      if (method === 'PATCH' && /^\/tiendas\/[^/]+\/background$/.test(path)) {
        const payload = (request.postDataJSON() ?? {}) as Record<string, unknown>;
        for (const [key, value] of Object.entries(payload)) {
          storefrontOverrides[key] = value;
        }
        await route.fulfill({ json: tiendaDemoResponse() });
        return;
      }

      if (method === 'PATCH' && /^\/tiendas\/[^/]+\/logo$/.test(path)) {
        const payload = (request.postDataJSON() ?? {}) as Record<string, unknown>;
        const logoId = payload['logo_objeto_id'];
        storefrontOverrides['logo_objeto_id'] = logoId ?? null;
        storefrontOverrides['logo_url'] =
          typeof logoId === 'string' && logoId ? `/api/v2/storage/public/objetos/${logoId}` : null;
        await route.fulfill({ json: tiendaDemoResponse() });
        return;
      }

      if (method === 'GET' && path === '/vendedores/me/tienda') {
        await route.fulfill({ json: tiendaDemoResponse() });
        return;
      }

      if (method === 'GET' && path === '/vendedores/me/productos') {
        await route.fulfill({ json: { data: PRODUCTOS_VENDEDOR } });
        return;
      }

      if (method === 'GET' && path === '/vendedores/me/ofertas') {
        const pagina = Number(url.searchParams.get('pagina') ?? 1) || 1;
        const limite = Number(url.searchParams.get('limite') ?? 20) || 20;
        const inicio = (pagina - 1) * limite;
        await route.fulfill({
          json: {
            items: ofertas.slice(inicio, inicio + limite),
            total: ofertas.length,
            pagina,
            limite,
            paginas: Math.max(1, Math.ceil(ofertas.length / limite)),
          },
        });
        return;
      }

      if (method === 'POST' && path === '/vendedores/productos') {
        const payload = request.postDataJSON() as Record<string, unknown> | null;
        const itemId = String(payload?.['item_id'] ?? '');
        const salePrice = Number(payload?.['precio_venta'] ?? 0);
        const participacionRaw = payload?.['participacion_empresa_porcentaje'];
        const participacion =
          typeof participacionRaw === 'number' &&
          Number.isInteger(participacionRaw) &&
          participacionRaw >= 7 &&
          participacionRaw <= 35
            ? participacionRaw
            : null;
        const producto = [...catalogo, ...PRODUCTOS].find((candidate) => candidate.id === itemId);
        if (!producto) {
          await route.fulfill({ status: 404, json: { mensaje: 'Producto no encontrado.' } });
          return;
        }
        const base =
          'precio' in producto
            ? Number(producto.precio)
            : Number('precio_base' in producto ? producto.precio_base : 0);
        const oferta = {
          id: `of-${Date.now()}`,
          tienda_id: 'tienda-demo',
          producto_id: itemId,
          sku: 'sku' in producto ? producto.sku : '',
          producto_nombre: 'nombre' in producto ? producto.nombre : 'Producto',
          precio_base: base,
          precio_venta: salePrice,
          participacion_empresa_porcentaje: participacion,
          stock: 'stock' in producto ? producto.stock : 0,
          estado: 'activa',
          creado_en: new Date().toISOString(),
        };
        ofertas.unshift(oferta);
        await route.fulfill({ status: 201, json: oferta });
        return;
      }

      if (method === 'PATCH' && /^\/vendedores\/productos\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const payload = request.postDataJSON() as {
          precio_venta?: string;
          participacion_empresa_porcentaje?: number | null;
        } | null;
        const oferta = ofertas.find((candidate) => candidate.id === id);
        const salePrice = Number(payload?.precio_venta);
        if (!oferta || !Number.isFinite(salePrice)) {
          await route.fulfill({ status: 404, json: { mensaje: 'Oferta no encontrada.' } });
          return;
        }
        if ('participacion_empresa_porcentaje' in (payload ?? {})) {
          const raw = payload?.participacion_empresa_porcentaje;
          if (raw === null) {
            oferta.participacion_empresa_porcentaje = null;
          } else if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 7 && raw <= 35) {
            oferta.participacion_empresa_porcentaje = raw;
          } else {
            await route.fulfill({
              status: 400,
              json: {
                mensaje: 'La participación empresarial debe estar entre 7 y 35 %.',
              },
            });
            return;
          }
        }
        oferta.precio_venta = salePrice;
        await route.fulfill({ json: oferta });
        return;
      }

      if (method === 'GET' && path === '/vendedores/clientes') {
        await route.fulfill({ json: { items: filtrarClientes(url.searchParams.get('q') ?? '') } });
        return;
      }

      if (method === 'GET' && /^\/orders\/tienda\/[^/]+$/.test(path)) {
        await route.fulfill({ json: { data: pedidos } });
        return;
      }

      if (method === 'GET' && path === '/orders/vendedor/mis-ventas') {
        await route.fulfill({ json: { data: pedidos } });
        return;
      }

      if (method === 'POST' && path === '/orders/vendedor') {
        const payload = request.postDataJSON() as {
          cliente_parte_id?: string;
          items?: { oferta_id?: string; cantidad?: number }[];
        } | null;
        const creado = crearPedido(
          {
            cliente_id: payload?.cliente_parte_id ?? null,
            items: (payload?.items ?? []).map((linea) => ({
              producto_id: OFERTAS_VENDEDOR.find((oferta) => oferta.id === linea.oferta_id)
                ?.producto_id,
              cantidad: linea.cantidad,
            })),
          },
          pedidos,
        );
        pedidos.unshift(creado);
        await route.fulfill({ status: 201, json: { data: creado } });
        return;
      }

      if (method === 'GET' && path === '/vendedores/pedidos') {
        await route.fulfill({ json: { data: pedidos } });
        return;
      }

      if (method === 'POST' && path === '/vendedores/pedidos') {
        const payload = request.postDataJSON() as PedidoCreadoPayload | null;
        const creado = crearPedido(payload, pedidos);
        pedidos.unshift(creado);
        await route.fulfill({ json: { data: creado } });
        return;
      }

      if (method === 'GET' && /^\/vendedores\/pedidos\/[^/]+$/.test(path)) {
        const id = decodeURIComponent(path.split('/')[3]);
        const pedido = pedidos.find((candidate) => candidate.id === id);
        if (pedido) {
          await route.fulfill({ json: { data: pedido } });
          return;
        }
        await route.fulfill({ status: 404, json: { mensaje: 'No se encontró el pedido.' } });
        return;
      }

      await route.fulfill({
        status: 404,
        json: { mensaje: `Ruta sin fixture E2E: ${method} ${path}` },
      });
    },
  );
}
