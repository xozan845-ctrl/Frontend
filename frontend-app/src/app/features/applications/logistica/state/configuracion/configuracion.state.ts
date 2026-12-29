import type { ConfiguracionLogistica } from '../../models/configuracion.model';

export interface ConfiguracionState {
  configuracion: ConfiguracionLogistica | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  actionError: string | null;
}
