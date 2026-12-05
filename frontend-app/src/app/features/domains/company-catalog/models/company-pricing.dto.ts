/** `ListaPrecioResponseDto` de pricing-service (snake_case y aliases camelCase). */
export interface BackendPriceListDTO {
  id?: string | null;
  empresa_id?: string | null;
  empresaId?: string | null;
  codigo?: string | null;
  code?: string | null;
  nombre?: string | null;
  name?: string | null;
  descripcion?: string | null;
  description?: string | null;
  moneda?: string | null;
  currency?: string | null;
  segmento_codigo?: string | null;
  segmentoCodigo?: string | null;
  segmentCode?: string | null;
  predeterminada?: boolean | null;
  isDefault?: boolean | null;
  activo?: boolean | null;
  active?: boolean | null;
  creado_en?: string | null;
  creadoEn?: string | null;
  actualizado_en?: string | null;
  actualizadoEn?: string | null;
}

/** `PrecioItemResponseDto` de pricing-service. */
export interface BackendPriceItemDTO {
  id?: string | null;
  empresa_id?: string | null;
  empresaId?: string | null;
  lista_id?: string | null;
  listaId?: string | null;
  listId?: string | null;
  item_id?: string | null;
  itemId?: string | null;
  desde_cantidad?: number | string | null;
  desdeCantidad?: number | string | null;
  fromQuantity?: number | string | null;
  hasta_cantidad?: number | string | null;
  hastaCantidad?: number | string | null;
  toQuantity?: number | string | null;
  precio_cents?: number | string | null;
  precioCents?: number | string | null;
  priceCents?: number | string | null;
  creado_en?: string | null;
  creadoEn?: string | null;
  actualizado_en?: string | null;
  actualizadoEn?: string | null;
}

/** Envoltura de listado de listas de precio. */
export interface BackendPriceListPageDTO {
  data?: BackendPriceListDTO[] | null;
  items?: BackendPriceListDTO[] | null;
  results?: BackendPriceListDTO[] | null;
}

/** Envoltura de listado de precios. */
export interface BackendPriceItemPageDTO {
  data?: BackendPriceItemDTO[] | null;
  items?: BackendPriceItemDTO[] | null;
  results?: BackendPriceItemDTO[] | null;
}

/** `TarifaItemResponseDto` de pricing-service. */
export interface BackendTariffDTO {
  id?: string | null;
  empresa_id?: string | null;
  empresaId?: string | null;
  item_id?: string | null;
  itemId?: string | null;
  desde?: string | null;
  from?: string | null;
  hasta?: string | null;
  to?: string | null;
  precio_cents?: number | string | null;
  precioCents?: number | string | null;
  priceCents?: number | string | null;
  creado_en?: string | null;
  creadoEn?: string | null;
  actualizado_en?: string | null;
  actualizadoEn?: string | null;
}

/** Envoltura de listado de tarifas. */
export interface BackendTariffPageDTO {
  data?: BackendTariffDTO[] | null;
  items?: BackendTariffDTO[] | null;
  results?: BackendTariffDTO[] | null;
}
