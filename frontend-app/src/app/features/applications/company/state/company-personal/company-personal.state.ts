import type {
  CompanyAssignment,
  CompanyInvitation,
  CompanyPosition,
  CompanyRole,
  PersonalPermission,
  StoreInvitation,
} from '../../models/personal.model';

export interface CompanyPersonalState {
  permissions: PersonalPermission[];
  roles: CompanyRole[];
  positions: CompanyPosition[];
  assignments: CompanyAssignment[];
  invitations: CompanyInvitation[];
  lastInvitation: CompanyInvitation | null;
  storeInvitation: StoreInvitation | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  saveError: string | null;
}
