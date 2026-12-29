import type { PersonalPermission } from '../models/personal.model';

/**
 * Catálogo de acciones que el backend valida para roles de empresa/negocio
 * (`identity.permisos`, migración 87). La UI solo permite acciones válidas.
 */
export const PERSONAL_PERMISSIONS: readonly PersonalPermission[] = [
  {
    code: 'catalogo.leer',
    module: 'Catálogo',
    label: 'Leer catálogo',
    description: 'Consultar items, precios e inventario.',
  },
  {
    code: 'catalogo.escribir',
    module: 'Catálogo',
    label: 'Gestionar catálogo',
    description: 'Crear y modificar items, precios e inventario.',
  },
  {
    code: 'inventario.leer',
    module: 'Inventario',
    label: 'Leer inventario',
    description: 'Consultar stock, lotes y movimientos.',
  },
  {
    code: 'inventario.escribir',
    module: 'Inventario',
    label: 'Gestionar inventario',
    description: 'Registrar movimientos, lotes y ajustes.',
  },
  {
    code: 'ordenes.leer',
    module: 'Órdenes',
    label: 'Leer órdenes',
    description: 'Consultar órdenes, timeline y reportes.',
  },
  {
    code: 'ordenes.crear',
    module: 'Órdenes',
    label: 'Crear órdenes',
    description: 'Crear órdenes y cotizaciones.',
  },
  {
    code: 'ordenes.gestionar',
    module: 'Órdenes',
    label: 'Gestionar órdenes',
    description: 'Cambiar estados y resolver cotizaciones.',
  },
  {
    code: 'agenda.leer',
    module: 'Agenda',
    label: 'Leer agenda',
    description: 'Consultar citas, recursos y disponibilidad.',
  },
  {
    code: 'agenda.escribir',
    module: 'Agenda',
    label: 'Gestionar agenda',
    description: 'Crear y modificar citas y recursos.',
  },
  {
    code: 'finanzas.leer',
    module: 'Finanzas',
    label: 'Leer finanzas',
    description: 'Consultar libros, comprobantes y reportes.',
  },
  {
    code: 'logistica.envios.leer',
    module: 'Logística',
    label: 'Leer envíos',
    description: 'Consultar guías y estado de envíos.',
  },
  {
    code: 'logistica.envios.asignar',
    module: 'Logística',
    label: 'Asignar envíos',
    description: 'Asignar proveedor o flota a un envío.',
  },
  {
    code: 'logistica.envios.actualizar',
    module: 'Logística',
    label: 'Actualizar envíos',
    description: 'Avanzar el estado de un envío.',
  },
  {
    code: 'logistica.ordenes.actualizar',
    module: 'Logística',
    label: 'Actualizar orden por logística',
    description: 'Avanzar el estado de una orden desde logística.',
  },
  {
    code: 'tiendas.leer',
    module: 'Tiendas',
    label: 'Leer tiendas',
    description: 'Consultar tiendas y ofertas.',
  },
  {
    code: 'tiendas.gestionar',
    module: 'Tiendas',
    label: 'Gestionar tiendas',
    description: 'Crear y modificar tiendas.',
  },
  {
    code: 'tiendas.ofertas.leer',
    module: 'Tiendas',
    label: 'Leer ofertas',
    description: 'Consultar ofertas de una tienda.',
  },
  {
    code: 'tiendas.ofertas.gestionar',
    module: 'Tiendas',
    label: 'Gestionar ofertas',
    description: 'Publicar y modificar ofertas.',
  },
  {
    code: 'personal.leer',
    module: 'Personal',
    label: 'Leer personal',
    description: 'Consultar roles, puestos, asignaciones e invitaciones.',
  },
  {
    code: 'personal.gestionar',
    module: 'Personal',
    label: 'Gestionar personal',
    description: 'Crear roles, puestos, asignaciones e invitaciones.',
  },
  {
    code: 'capacidades.leer',
    module: 'Capacidades',
    label: 'Leer capacidades',
    description: 'Consultar capacidades de empresa o negocio.',
  },
  {
    code: 'capacidades.gestionar',
    module: 'Capacidades',
    label: 'Gestionar capacidades',
    description: 'Activar o desactivar capacidades.',
  },
  {
    code: 'facturacion.comprobantes.leer',
    module: 'Facturación',
    label: 'Leer comprobantes',
    description: 'Consultar comprobantes de la tienda asignada.',
  },
  {
    code: 'facturacion.comprobantes.emitir',
    module: 'Facturación',
    label: 'Emitir comprobantes',
    description: 'Emitir facturas para ventas de la tienda asignada.',
  },
  {
    code: 'auditoria.leer',
    module: 'Auditoría',
    label: 'Leer auditoría',
    description: 'Consultar cambios de negocio, roles, personal y capacidades.',
  },
];

/** Módulos únicos en el orden del catálogo, para agrupar los checkboxes. */
export const PERSONAL_PERMISSION_MODULES: readonly string[] = [
  ...new Set(PERSONAL_PERMISSIONS.map((permission) => permission.module)),
];
