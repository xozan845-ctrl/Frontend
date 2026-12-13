import type {
  CompanyAssignment,
  CompanyInvitation,
  CompanyPosition,
  CompanyRole,
} from '../../models/personal.model';

export interface CompanyPersonalState {
  roles: CompanyRole[];
  positions: CompanyPosition[];
  assignments: CompanyAssignment[];
  invitations: CompanyInvitation[];
  lastInvitation: CompanyInvitation | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  saveError: string | null;
}
