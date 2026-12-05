/** `ItemSerieResponseDto` de item-service. */
export interface BackendSerialUnitDTO {
  id?: string | null;
  empresa_id?: string | null;
  empresaId?: string | null;
  item_id?: string | null;
  itemId?: string | null;
  ubicacion_id?: string | null;
  ubicacionId?: string | null;
  locationId?: string | null;
  serial?: string | null;
  imei?: string | null;
  estado?: string | null;
  status?: string | null;
  metadata?: Record<string, unknown> | null;
  creado_en?: string | null;
  creadoEn?: string | null;
  actualizado_en?: string | null;
  actualizadoEn?: string | null;
}

/** Envoltura de listado de unidades serializadas. */
export interface BackendSerialUnitPageDTO {
  data?: BackendSerialUnitDTO[] | null;
  items?: BackendSerialUnitDTO[] | null;
  results?: BackendSerialUnitDTO[] | null;
}

/** `HabilitarSerializacionItemResponseDto`. */
export interface BackendSerializationStateDTO {
  item_id?: string | null;
  itemId?: string | null;
  track_serial?: boolean | null;
  trackSerial?: boolean | null;
}
