import type { BusinessPack, BusinessVertical } from '../../models/business-setup.model';
export interface BusinessSetupState {
  verticals: BusinessVertical[];
  packs: BusinessPack[];
  selectedPack: BusinessPack | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  created: boolean;
}
