/** Negocio operativo de la empresa (`GET /auth/negocios` y `/empresas/:id/negocios`). */
export interface Business {
  id: string;
  code: string;
  name: string;
  verticalId: string;
  verticalName?: string;
  packCode?: string;
  packVersion?: number;
  packName?: string;
  isDefault: boolean;
  status?: string;
  archivedAt?: string;
}

/** Alta de un negocio dentro de la empresa (`POST /empresas/:id/negocios`). */
export interface CreateBusinessData {
  code: string;
  name: string;
  verticalId: string;
  packCode: string;
  packVersion: number;
}

/** Estados que acepta `PATCH /empresas/:id/negocios/:id/estado`. */
export type BusinessStatus = 'activo' | 'suspendido' | 'archivado';
