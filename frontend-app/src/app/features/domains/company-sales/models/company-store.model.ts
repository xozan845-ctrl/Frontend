/** Tienda consolidada de la empresa (`TiendaResponseDto`). */
export interface CompanyStore {
  id: string;
  companyId: string;
  ownerUserId: string;
  sellerId: string;
  name: string;
  description: string;
  participationPercentage: number;
  createdAt: string;
}

/** Alta de una tienda para el negocio activo (`POST /vendedores/tienda`). */
export interface CreateCompanyStoreData {
  name: string;
  description?: string;
}
