import type { VendorStoreProfile } from '@domains/store-sales/public-api';

export interface StoreSettingsState {
  profile: VendorStoreProfile | null;
  loading: boolean;
  saving: boolean;
  uploadingSeoImage: boolean;
  error: string | null;
}
