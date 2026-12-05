/** `CuponResponseDto` de pricing-service (snake_case y aliases camelCase). */
export interface BackendCouponDTO {
  id?: string | null;
  empresa_id?: string | null;
  empresaId?: string | null;
  codigo?: string | null;
  code?: string | null;
  nombre?: string | null;
  name?: string | null;
  tipo?: string | null;
  type?: string | null;
  valor?: number | string | null;
  value?: number | string | null;
  minimo_compra_cents?: number | string | null;
  minimoCompraCents?: number | string | null;
  minPurchaseCents?: number | string | null;
  maximo_descuento_cents?: number | string | null;
  maximoDescuentoCents?: number | string | null;
  maxDiscountCents?: number | string | null;
  usos_maximos?: number | string | null;
  usosMaximos?: number | string | null;
  maxUses?: number | string | null;
  usos_actuales?: number | string | null;
  usosActuales?: number | string | null;
  currentUses?: number | string | null;
  fecha_desde?: string | null;
  fechaDesde?: string | null;
  from?: string | null;
  fecha_hasta?: string | null;
  fechaHasta?: string | null;
  to?: string | null;
  activo?: boolean | null;
  active?: boolean | null;
  creado_en?: string | null;
  creadoEn?: string | null;
  actualizado_en?: string | null;
  actualizadoEn?: string | null;
}

/** Envoltura de listado de cupones. */
export interface BackendCouponPageDTO {
  data?: BackendCouponDTO[] | null;
  items?: BackendCouponDTO[] | null;
  results?: BackendCouponDTO[] | null;
}
