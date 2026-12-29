/** `ConfiguracionLogisticaResponseDto` real de `GET /logistica/configuracion`. */
export const CONFIGURACION_FIXTURE = {
  empresa_id: 'empresa-demo',
  nombre_operacion: 'Operación Centro',
  telefono_contacto: '+505 8888 0000',
  correo_contacto: 'ops@empresa.test',
  hora_corte: '17:00',
  permitir_contraentrega: false,
  notificar_incidencias: true,
  configurada: true,
  actualizado_en: '2026-10-22T10:00:00.000Z',
} as const;
