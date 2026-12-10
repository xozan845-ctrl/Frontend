import type { FiscalConfig } from '../../models/fiscal-config.model';

export interface FiscalConfigState {
  config: FiscalConfig | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
}
