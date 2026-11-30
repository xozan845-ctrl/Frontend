/** Empresa es el tenant fiscal; Negocio es su unidad operativa; Tienda es un canal. */
export interface Business {
  id: string;
  companyId: string;
  code: string;
  name: string;
  verticalId: string;
  pack: { code: string; version: number } | null;
  status: 'activo' | 'suspendido' | 'inactivo';
  isDefault: boolean;
}

export interface CreateBusiness {
  code: string;
  name: string;
  verticalId: string;
  packCode: string;
  packVersion: number;
}
