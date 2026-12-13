import type { IncorporationInvitation } from '../../models/personal.model';

export interface IncorporationState {
  invitation: IncorporationInvitation | null;
  loading: boolean;
  accepting: boolean;
  accepted: boolean;
  error: string | null;
}
