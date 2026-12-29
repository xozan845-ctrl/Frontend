import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { CambioConfiguracionInput, ConfiguracionLogistica } from '../models/configuracion.model';

/** Puerto de configuración operativa de logística (`/logistica/configuracion`). */
export interface ConfiguracionRepository {
  obtener(): Observable<ConfiguracionLogistica>;
  actualizar(cambio: CambioConfiguracionInput): Observable<ConfiguracionLogistica>;
}

export const CONFIGURACION_REPOSITORY = new InjectionToken<ConfiguracionRepository>(
  'ConfiguracionRepository',
);
