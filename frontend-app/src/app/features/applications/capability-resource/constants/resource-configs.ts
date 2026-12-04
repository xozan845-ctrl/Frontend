import type { CapabilityResourceConfig } from '../models/resource-config.model';

const CURRENCY_FIELD = {
  key: 'moneda',
  label: 'Moneda',
  type: 'text' as const,
  placeholder: 'NIO',
  defaultValue: 'NIO',
};

/**
 * Registro declarativo de pantallas por capacidad. Añadir una vertical nueva
 * consiste en registrar features + configuración, no en duplicar componentes.
 */
export const CAPABILITY_RESOURCES: readonly CapabilityResourceConfig[] = [
  {
    id: 'agenda-citas',
    title: 'Agenda',
    description: 'Citas, disponibilidad y bloqueos de recursos reservables.',
    feature: 'agenda.citas',
    endpoint: '/scheduling/citas',
    createLabel: 'Nueva cita',
    emptyMessage: 'Aún no hay citas para este negocio.',
    columns: [
      { key: 'inicia_en', label: 'Inicio', type: 'datetime' },
      { key: 'termina_en', label: 'Fin', type: 'datetime' },
      { key: 'recurso_id', label: 'Recurso' },
      { key: 'parte_id', label: 'Cliente' },
      { key: 'estado', label: 'Estado', type: 'badge' },
    ],
    fields: [
      {
        key: 'recurso_id',
        label: 'Recurso',
        type: 'select',
        required: true,
        optionsSource: { endpoint: '/scheduling/recursos', valuePath: 'id', labelPath: 'nombre' },
      },
      {
        key: 'parte_id',
        label: 'Cliente / parte',
        type: 'select',
        required: true,
        optionsSource: {
          endpoint: '/empresas/{empresaId}/partes',
          valuePath: 'id',
          labelPath: 'nombre',
        },
      },
      { key: 'inicia_en', label: 'Inicio', type: 'datetime', required: true },
      { key: 'termina_en', label: 'Fin', type: 'datetime', required: true },
      { key: 'notas', label: 'Notas', type: 'textarea' },
    ],
    actions: [
      {
        key: 'cancelar',
        label: 'Cancelar',
        method: 'PATCH',
        path: '/scheduling/citas/{id}/cancelar',
        confirm: '¿Cancelar esta cita?',
      },
    ],
  },
  {
    id: 'agenda-recursos',
    title: 'Recursos reservables',
    description: 'Profesionales, salas, sillones o vehículos que se pueden agendar.',
    feature: 'agenda.recursos',
    endpoint: '/scheduling/recursos',
    createLabel: 'Nuevo recurso',
    emptyMessage: 'Aún no hay recursos reservables.',
    columns: [
      { key: 'nombre', label: 'Nombre' },
      { key: 'tipo', label: 'Tipo', type: 'badge' },
      { key: 'capacidad', label: 'Capacidad', type: 'number' },
      { key: 'activo', label: 'Activo', type: 'badge' },
    ],
    fields: [
      {
        key: 'tipo',
        label: 'Tipo',
        type: 'select',
        required: true,
        options: [
          { value: 'profesional', label: 'Profesional' },
          { value: 'sala', label: 'Sala' },
          { value: 'sillon', label: 'Sillón' },
          { value: 'vehiculo', label: 'Vehículo' },
          { value: 'otro', label: 'Otro' },
        ],
      },
      { key: 'nombre', label: 'Nombre', type: 'text', required: true },
      { key: 'capacidad', label: 'Capacidad simultánea', type: 'number', min: 1, defaultValue: 1 },
      { key: 'atributos', label: 'Atributos (JSON)', type: 'json' },
    ],
  },
  {
    id: 'agenda-bloqueos',
    title: 'Bloqueos de agenda',
    description: 'Franjas en las que un recurso no está disponible.',
    feature: 'agenda.bloqueos',
    endpoint: '/scheduling/bloqueos',
    createLabel: 'Nuevo bloqueo',
    emptyMessage: 'No hay bloqueos registrados.',
    columns: [
      { key: 'recurso_id', label: 'Recurso' },
      { key: 'inicia_en', label: 'Inicio', type: 'datetime' },
      { key: 'termina_en', label: 'Fin', type: 'datetime' },
      { key: 'motivo', label: 'Motivo' },
    ],
    fields: [
      {
        key: 'recurso_id',
        label: 'Recurso',
        type: 'select',
        required: true,
        optionsSource: { endpoint: '/scheduling/recursos', valuePath: 'id', labelPath: 'nombre' },
      },
      { key: 'inicia_en', label: 'Inicio', type: 'datetime', required: true },
      { key: 'termina_en', label: 'Fin', type: 'datetime', required: true },
      { key: 'motivo', label: 'Motivo', type: 'text' },
    ],
  },
  {
    id: 'lotes',
    title: 'Lotes y vencimientos',
    description: 'Trazabilidad FEFO de farmacia: lote, vencimiento y cantidad.',
    feature: 'inventario.lotes',
    endpoint: '/admin/inventario/lotes',
    createLabel: 'Nuevo lote',
    emptyMessage: 'Aún no hay lotes registrados.',
    columns: [
      { key: 'codigo_lote', label: 'Lote' },
      { key: 'item_id', label: 'Item' },
      { key: 'vence_en', label: 'Vence', type: 'date' },
      { key: 'cantidad_inicial', label: 'Inicial', type: 'number' },
      { key: 'cantidad_disponible', label: 'Disponible', type: 'number' },
    ],
    fields: [
      {
        key: 'item_id',
        label: 'Producto',
        type: 'select',
        required: true,
        optionsSource: {
          endpoint: '/catalog/items?tipo=producto',
          valuePath: 'item_id',
          labelPath: 'nombre',
        },
      },
      { key: 'codigo_lote', label: 'Código de lote', type: 'text', required: true },
      { key: 'vence_en', label: 'Vencimiento', type: 'date' },
      {
        key: 'cantidad_inicial',
        label: 'Cantidad inicial',
        type: 'number',
        required: true,
        min: 0,
      },
      { key: 'proveedor_id', label: 'Proveedor (UUID)', type: 'text' },
    ],
  },
  {
    id: 'contratos',
    title: 'Contratos',
    description: 'Acuerdos con depósito, garantía y retención.',
    feature: 'ordenes.contratos',
    endpoint: '/contratos',
    createLabel: 'Nuevo contrato',
    emptyMessage: 'Aún no hay contratos.',
    columns: [
      { key: 'titulo', label: 'Título' },
      { key: 'tipo', label: 'Tipo', type: 'badge' },
      { key: 'estado', label: 'Estado', type: 'badge' },
      { key: 'inicia_en', label: 'Inicio', type: 'date' },
      { key: 'termina_en', label: 'Fin', type: 'date' },
      { key: 'deposito', label: 'Depósito', type: 'money' },
    ],
    fields: [
      { key: 'titulo', label: 'Título', type: 'text', required: true },
      {
        key: 'tipo',
        label: 'Tipo',
        type: 'select',
        options: [
          { value: 'alquiler', label: 'Alquiler' },
          { value: 'servicio', label: 'Servicio' },
          { value: 'compra', label: 'Compra' },
          { value: 'otro', label: 'Otro' },
        ],
        defaultValue: 'servicio',
      },
      { key: 'descripcion', label: 'Descripción', type: 'textarea' },
      { key: 'inicia_en', label: 'Inicio', type: 'date' },
      { key: 'termina_en', label: 'Fin', type: 'date' },
      { key: 'deposito', label: 'Depósito', type: 'text', placeholder: '0.00' },
      { key: 'garantia', label: 'Garantía', type: 'text', placeholder: '0.00' },
      CURRENCY_FIELD,
    ],
    actions: [
      {
        key: 'finalizar',
        label: 'Finalizar',
        method: 'POST',
        path: '/contratos/{id}/finalizar',
        confirm: '¿Finalizar este contrato?',
      },
    ],
  },
  {
    id: 'suscripciones',
    title: 'Suscripciones',
    description: 'Compras recurrentes semanales, mensuales o anuales.',
    feature: 'ordenes.suscripciones',
    endpoint: '/suscripciones',
    createLabel: 'Nueva suscripción',
    emptyMessage: 'Aún no hay suscripciones.',
    columns: [
      { key: 'intervalo', label: 'Intervalo', type: 'badge' },
      { key: 'estado', label: 'Estado', type: 'badge' },
      { key: 'cantidad', label: 'Cantidad', type: 'number' },
      { key: 'proxima_ejecucion', label: 'Próxima', type: 'date' },
      { key: 'fin_en', label: 'Fin', type: 'date' },
    ],
    fields: [
      { key: 'oferta_id', label: 'Oferta (UUID)', type: 'text', required: true },
      {
        key: 'intervalo',
        label: 'Intervalo',
        type: 'select',
        required: true,
        options: [
          { value: 'semanal', label: 'Semanal' },
          { value: 'mensual', label: 'Mensual' },
          { value: 'anual', label: 'Anual' },
        ],
        defaultValue: 'mensual',
      },
      { key: 'cantidad', label: 'Cantidad', type: 'number', min: 1, defaultValue: 1 },
      { key: 'proxima_ejecucion', label: 'Próxima ejecución', type: 'date' },
      { key: 'fin_en', label: 'Fin', type: 'date' },
    ],
    actions: [
      { key: 'pausar', label: 'Pausar', method: 'POST', path: '/suscripciones/{id}/pausar' },
      { key: 'reanudar', label: 'Reanudar', method: 'POST', path: '/suscripciones/{id}/reanudar' },
      {
        key: 'cancelar',
        label: 'Cancelar',
        method: 'POST',
        path: '/suscripciones/{id}/cancelar',
        confirm: '¿Cancelar esta suscripción?',
      },
    ],
  },
  {
    id: 'mesas',
    title: 'Mesas',
    description: 'Salón, mesas y comandas por estación.',
    feature: 'ordenes.mesas',
    endpoint: '/mesas',
    createLabel: 'Nueva mesa',
    emptyMessage: 'Aún no hay mesas.',
    columns: [
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'capacidad', label: 'Capacidad', type: 'number' },
      { key: 'zona', label: 'Zona' },
      { key: 'estado', label: 'Estado', type: 'badge' },
    ],
    fields: [
      { key: 'codigo', label: 'Código', type: 'text', required: true },
      { key: 'nombre', label: 'Nombre', type: 'text', required: true },
      { key: 'capacidad', label: 'Capacidad', type: 'number', min: 1, defaultValue: 2 },
      { key: 'zona', label: 'Zona', type: 'text' },
      {
        key: 'estado',
        label: 'Estado',
        type: 'select',
        options: [
          { value: 'libre', label: 'Libre' },
          { value: 'ocupada', label: 'Ocupada' },
          { value: 'reservada', label: 'Reservada' },
          { value: 'inactiva', label: 'Inactiva' },
        ],
        defaultValue: 'libre',
      },
    ],
  },
  {
    id: 'comandas',
    title: 'Comandas',
    description: 'Preparación por estación: cocina, bar u otras.',
    feature: 'ordenes.comandas',
    endpoint: '/comandas',
    createLabel: 'Nueva comanda',
    emptyMessage: 'Aún no hay comandas.',
    columns: [
      { key: 'estacion', label: 'Estación' },
      { key: 'estado', label: 'Estado', type: 'badge' },
      { key: 'mesa_id', label: 'Mesa' },
      { key: 'notas', label: 'Notas' },
    ],
    fields: [
      { key: 'estacion', label: 'Estación', type: 'text', required: true },
      {
        key: 'mesa_id',
        label: 'Mesa',
        type: 'select',
        optionsSource: { endpoint: '/mesas', valuePath: 'id', labelPath: 'nombre' },
      },
      { key: 'notas', label: 'Notas', type: 'textarea' },
    ],
  },
  {
    id: 'liquidaciones',
    title: 'Liquidaciones',
    description: 'Cortes y comisiones del negocio.',
    feature: 'comisiones.liquidaciones',
    endpoint: '/empresarios/me/liquidaciones',
    emptyMessage: 'Aún no hay liquidaciones.',
    columns: [
      { key: 'periodo_desde', label: 'Desde', type: 'date' },
      { key: 'periodo_hasta', label: 'Hasta', type: 'date' },
      { key: 'estado', label: 'Estado', type: 'badge' },
      { key: 'total', label: 'Total', type: 'money' },
    ],
    fields: [],
  },
];

const BY_ID = new Map(CAPABILITY_RESOURCES.map((config) => [config.id, config]));

export function capabilityResourceById(
  id: string | null | undefined,
): CapabilityResourceConfig | null {
  if (!id) return null;
  return BY_ID.get(id) ?? null;
}

export function capabilityResourcesByFeature(feature: string): CapabilityResourceConfig[] {
  return CAPABILITY_RESOURCES.filter((config) => config.feature === feature);
}
