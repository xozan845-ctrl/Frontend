/** Tienda consolidada de la empresa (`TiendaResponseDto`). */
export interface CompanyStore {
  id: string;
  companyId: string;
  /** Negocio al que pertenece la tienda (`negocio_id`), si el contrato lo expone. */
  businessId?: string | null;
  ownerUserId: string;
  sellerId: string;
  name: string;
  description: string;
  /** Dirección física de la tienda, si el contrato la expone. */
  address?: string;
  city?: string;
  department?: string;
  country?: string;
  /** Coordenadas opcionales para abrir la ubicación exacta en mapas. */
  latitude?: number;
  longitude?: number;
  /** Teléfono o WhatsApp de contacto de la tienda, si el contrato lo expone. */
  phone?: string;
  /** UUID del objeto de storage con el logo de la tienda (`logo_objeto_id`). */
  logoObjectId?: string;
  /** URL pública del logo; puede venir derivada del backend (`logo_url`). */
  logoUrl?: string;
  createdAt: string;
}

/** Alta de una tienda para el negocio activo (`POST /vendedores/tienda`). */
export interface CreateCompanyStoreData {
  name: string;
  description?: string;
}
