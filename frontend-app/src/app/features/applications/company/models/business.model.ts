/** Negocio operativo de la empresa (`GET /auth/negocios`). */
export interface Business {
  id: string;
  code: string;
  name: string;
  verticalId: string;
  packCode?: string;
  packVersion?: number;
  isDefault: boolean;
}
