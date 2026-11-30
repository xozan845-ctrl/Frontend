/** Wire format de identity v2. Los aliases legacy se resuelven solo en el adapter. */
export interface BackendSessionUserDTO {
  id: string;
  correo: string;
  nombre: string;
  rol: string;
  tenant_id?: string;
  negocio_id?: string;
  tienda_id?: string;
  personal_id?: string;
  permisos?: readonly string[];
}

export interface BackendAuthSessionDTO {
  access_token: string;
  refresh_token: string;
  expira_en: number;
  usuario: BackendSessionUserDTO;
}
