import type { CompanyStore } from '@domains/company-sales/public-api';
import type { PublicStoreInvitation } from '../../models/personal.model';

export interface StoreInvitationState {
  invitation: PublicStoreInvitation | null;
  loading: boolean;
  accepting: boolean;
  accepted: boolean;
  savingStore: boolean;
  createdStore: CompanyStore | null;
  sessionRefreshed: boolean;
  error: string | null;
  storeError: string | null;
}
