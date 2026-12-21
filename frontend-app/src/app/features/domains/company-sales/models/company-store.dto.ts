/** Datos de ubicación física de la tienda (`direccion`, `latitud`, ...). */
export interface BackendCompanyStoreLocationDTO {
  direccion?: string | null;
  address?: string | null;
  ciudad?: string | null;
  city?: string | null;
  departamento?: string | null;
  department?: string | null;
  pais?: string | null;
  country?: string | null;
  latitud?: string | number | null;
  latitude?: string | number | null;
  lat?: string | number | null;
  longitud?: string | number | null;
  longitude?: string | number | null;
  lng?: string | number | null;
  lon?: string | number | null;
}

/** `TiendaResponseDto` de Core Engine. */
export interface BackendCompanyStoreDTO extends BackendCompanyStoreLocationDTO {
  id?: string | null;
  empresa_id?: string | null;
  empresaId?: string | null;
  propietario_usuario_id?: string | null;
  propietarioUsuarioId?: string | null;
  participacion_porcentaje?: string | number | null;
  participacionPorcentaje?: string | number | null;
  vendedor_id?: string | null;
  vendedorId?: string | null;
  nombre?: string | null;
  descripcion?: string | null;
  ubicacion?: string | BackendCompanyStoreLocationDTO | null;
  location?: string | BackendCompanyStoreLocationDTO | null;
  ubicacion_lat?: string | number | null;
  ubicacion_lng?: string | number | null;
  telefono?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  celular?: string | null;
  logo_objeto_id?: string | null;
  logoObjectId?: string | null;
  logo_url?: string | null;
  logoUrl?: string | null;
  imagen_url?: string | null;
  imagenUrl?: string | null;
  creado_en?: string | null;
  creadoEn?: string | null;
}
