import {
  adaptAssignmentFromBackend,
  adaptIncorporationFromBackend,
  adaptInvitationFromBackend,
  adaptPermissionListFromBackend,
  adaptPositionFromBackend,
  adaptRoleFromBackend,
} from './personal.adapter';
import {
  INCORPORATION_FIXTURE,
  PERSONAL_ASSIGNMENTS_FIXTURE,
  PERSONAL_INVITATIONS_FIXTURE,
  PERSONAL_POSITIONS_FIXTURE,
  PERSONAL_ROLES_FIXTURE,
} from '../fixtures/personal.fixture';

describe('personal.adapter', () => {
  it('debe normalizar rol, puesto, asignación e invitación', () => {
    expect(adaptRoleFromBackend(PERSONAL_ROLES_FIXTURE.data[0])).toMatchObject({
      id: 'rol-1',
      code: 'cajero',
      permissions: ['catalogo.leer', 'ordenes.leer'],
      active: true,
    });
    expect(adaptPositionFromBackend(PERSONAL_POSITIONS_FIXTURE.data[0])).toMatchObject({
      id: 'puesto-1',
      storeId: 'tienda-1',
      businessId: 'negocio-1',
    });
    expect(adaptAssignmentFromBackend(PERSONAL_ASSIGNMENTS_FIXTURE.data[0])).toMatchObject({
      userName: 'Ana Pérez',
      roleName: 'Cajero',
      storeName: 'Centro',
      status: 'activa',
      participationPercentage: 25,
    });
    expect(adaptInvitationFromBackend(PERSONAL_INVITATIONS_FIXTURE.data[0])).toMatchObject({
      email: 'nuevo@empresa.test',
      status: 'pendiente',
      participationPercentage: 20,
      url: 'https://app.test/incorporacion/token-1',
    });
    expect(adaptIncorporationFromBackend(INCORPORATION_FIXTURE)).toMatchObject({
      valid: true,
      companyName: 'Empresa Demo',
      roleName: 'Cajero',
    });
  });

  it('debe desempaquetar el envelope { data, meta } de las respuestas del API', () => {
    expect(
      adaptInvitationFromBackend({ data: PERSONAL_INVITATIONS_FIXTURE.data[0], meta: {} }),
    ).toMatchObject({
      id: 'invitacion-1',
      email: 'nuevo@empresa.test',
      companyName: 'Empresa Demo',
      url: 'https://app.test/incorporacion/token-1',
    });
    expect(adaptIncorporationFromBackend({ data: INCORPORATION_FIXTURE, meta: {} })).toMatchObject({
      valid: true,
      companyName: 'Empresa Demo',
    });
  });

  it('debe normalizar porcentajes alternativos y descartar valores inválidos', () => {
    const base = PERSONAL_ASSIGNMENTS_FIXTURE.data[0];
    expect(
      adaptAssignmentFromBackend({
        ...base,
        participacion_porcentaje: 120,
        participationPercentage: '30',
      }),
    ).toMatchObject({ participationPercentage: 30 });
    expect(
      adaptAssignmentFromBackend({ ...base, participacion_porcentaje: '' })
        ?.participationPercentage,
    ).toBeNull();
    expect(
      adaptAssignmentFromBackend({ ...base, participacion_porcentaje: 'no-numero' })
        ?.participationPercentage,
    ).toBeNull();
    expect(
      adaptInvitationFromBackend({
        ...PERSONAL_INVITATIONS_FIXTURE.data[0],
        participacion_porcentaje: null,
        participationPercentage: -5,
      })?.participationPercentage,
    ).toBeNull();
  });

  it('debe normalizar canal, estado de correo, metadata y catálogo de permisos', () => {
    expect(
      adaptInvitationFromBackend({
        ...PERSONAL_INVITATIONS_FIXTURE.data[0],
        canal: 'whatsapp',
        correo_enviado: false,
      }),
    ).toMatchObject({ channel: 'whatsapp', emailDelivered: false });
    expect(adaptInvitationFromBackend({ ...PERSONAL_INVITATIONS_FIXTURE.data[0] })).toMatchObject({
      channel: 'email',
    });
    expect(
      adaptPositionFromBackend({
        ...PERSONAL_POSITIONS_FIXTURE.data[0],
        tienda_nombre: 'Centro',
        metadata: { zona: 'mostrador' },
      }),
    ).toMatchObject({ storeName: 'Centro', metadata: { zona: 'mostrador' } });
    expect(
      adaptPermissionListFromBackend({
        data: [
          {
            codigo: 'auditoria.leer',
            modulo: 'identity',
            nombre: 'Leer auditoría',
            descripcion: 'Consultar cambios.',
          },
          { modulo: 'sin-codigo' },
        ],
      }),
    ).toEqual([
      {
        code: 'auditoria.leer',
        module: 'identity',
        label: 'Leer auditoría',
        description: 'Consultar cambios.',
      },
    ]);
  });

  it('debe devolver null sin id y tolerar respuestas vacías', () => {
    expect(adaptRoleFromBackend({ nombre: 'Sin id' })).toBeNull();
    expect(adaptPositionFromBackend(null)).toBeNull();
    expect(adaptAssignmentFromBackend({})).toBeNull();
    expect(adaptInvitationFromBackend(null)).toBeNull();
    expect(adaptIncorporationFromBackend(null)).toBeNull();
    expect(adaptIncorporationFromBackend({})).toBeNull();
    expect(adaptPermissionListFromBackend(null)).toEqual([]);
  });
});
