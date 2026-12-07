/** `UbicacionResponseDto` de inventory-service. */
export interface BackendLocationDTO {
  id?: string | null;
  empresa_id?: string | null;
  empresaId?: string | null;
  negocio_id?: string | null;
  negocioId?: string | null;
  codigo?: string | null;
  code?: string | null;
  nombre?: string | null;
  name?: string | null;
  tipo?: string | null;
  type?: string | null;
  direccion?: string | null;
  address?: string | null;
  predeterminada?: boolean | null;
  isDefault?: boolean | null;
  activo?: boolean | null;
  active?: boolean | null;
  creado_en?: string | null;
  creadoEn?: string | null;
  actualizado_en?: string | null;
  actualizadoEn?: string | null;
}

/** Fila de stock por ubicación. */
export interface BackendLocationStockDTO {
  ubicacion_id?: string | null;
  ubicacionId?: string | null;
  locationId?: string | null;
  ubicacion_codigo?: string | null;
  ubicacionCodigo?: string | null;
  locationCode?: string | null;
  ubicacion_nombre?: string | null;
  ubicacionNombre?: string | null;
  locationName?: string | null;
  item_id?: string | null;
  itemId?: string | null;
  sku?: string | null;
  nombre?: string | null;
  name?: string | null;
  stock?: number | string | null;
  stock_total?: number | string | null;
  stockTotal?: number | string | null;
}

/** Envoltura de listado de ubicaciones o stock. */
export interface BackendLocationPageDTO {
  data?: BackendLocationDTO[] | null;
  items?: BackendLocationDTO[] | null;
  results?: BackendLocationDTO[] | null;
}
