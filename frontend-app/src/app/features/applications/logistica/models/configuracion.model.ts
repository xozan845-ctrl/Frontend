/** Configuración operativa de logística de la empresa. */
export interface ConfiguracionLogistica {
  companyId: string;
  nombreOperacion: string;
  telefonoContacto: string | null;
  correoContacto: string | null;
  horaCorte: string | null;
  permitirContraentrega: boolean;
  notificarIncidencias: boolean;
  configurada: boolean;
  updatedAt: string | null;
}

/** Cambios enviados a `PATCH /logistica/configuracion`. */
export interface CambioConfiguracionInput {
  nombreOperacion: string;
  telefonoContacto: string;
  correoContacto: string;
  horaCorte: string;
  permitirContraentrega: boolean;
  notificarIncidencias: boolean;
}
