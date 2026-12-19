/** Tienda consolidada de la empresa (`TiendaResponseDto`). */
export interface CompanyStore {
  id: string;
  companyId: string;
  ownerUserId: string;
  sellerId: string;
  name: string;
  description: string;
  /** UUID del objeto de storage con el logo de la tienda (`logo_objeto_id`). */
  logoObjectId?: string;
  /** URL pública del logo; puede venir derivada del backend (`logo_url`). */
  logoUrl?: string;
  participationPercentage: number;
  createdAt: string;
}

/** Alta de una tienda para el negocio activo (`POST /vendedores/tienda`). */
export interface CreateCompanyStoreData {
  name: string;
  description?: string;
}
