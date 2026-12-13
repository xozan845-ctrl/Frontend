import {
  adaptAssignmentListFromBackend,
  adaptInvitationListFromBackend,
  adaptPositionListFromBackend,
  adaptRoleListFromBackend,
} from './personal.adapter';
import {
  PERSONAL_ASSIGNMENTS_FIXTURE,
  PERSONAL_INVITATIONS_FIXTURE,
  PERSONAL_POSITIONS_FIXTURE,
  PERSONAL_ROLES_FIXTURE,
} from '../fixtures/personal.fixture';

// R-C-8: contrato contra fixtures versionados del backend, no contra el servicio en vivo.
describe('personal.contract', () => {
  it('debe normalizar las listas de personal', () => {
    expect(adaptRoleListFromBackend(PERSONAL_ROLES_FIXTURE)).toHaveLength(1);
    expect(adaptPositionListFromBackend(PERSONAL_POSITIONS_FIXTURE)).toHaveLength(1);
    expect(adaptAssignmentListFromBackend(PERSONAL_ASSIGNMENTS_FIXTURE)).toHaveLength(1);
    expect(adaptInvitationListFromBackend(PERSONAL_INVITATIONS_FIXTURE)).toHaveLength(1);
  });
});
