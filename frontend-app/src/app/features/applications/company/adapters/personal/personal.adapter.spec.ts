import {
  adaptAssignmentFromBackend,
  adaptIncorporationFromBackend,
  adaptInvitationFromBackend,
  adaptPermissionListFromBackend,
  adaptPositionFromBackend,
  adaptPublicStoreInvitationFromBackend,
  adaptRoleFromBackend,
  adaptStoreInvitationFromBackend,
  adaptStoreInvitationListFromBackend,
} from './personal.adapter';
import {
  INCORPORATION_FIXTURE,
  PERSONAL_ASSIGNMENTS_FIXTURE,
  PERSONAL_INVITATIONS_FIXTURE,
  PERSONAL_POSITIONS_FIXTURE,
  PERSONAL_ROLES_FIXTURE,
  PUBLIC_STORE_INVITATION_FIXTURE,
  STORE_INVITATION_FIXTURE,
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
    });
    expect(adaptInvitationFromBackend(PERSONAL_INVITATIONS_FIXTURE.data[0])).toMatchObject({
      email: 'nuevo@empresa.test',
      status: 'pendiente',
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

  it('debe normalizar el enlace para crear tienda y su consulta pública', () => {
    expect(adaptStoreInvitationListFromBackend(STORE_INVITATION_FIXTURE)).toEqual([
      {
        id: 'enlace-1',
        businessId: 'negocio-1',
        status: 'activa',
        expiresAt: '2027-01-06T10:00:00.000Z',
        createdAt: '2026-12-30T10:00:00.000Z',
        url: 'https://app.test/crear-tienda/enlace-1.firma',
        uses: 0,
      },
    ]);
    expect(
      adaptInvitationFromBackend({
        ...PERSONAL_INVITATIONS_FIXTURE.data[0],
        canal: 'whatsapp',
        whatsapp_phone: '50588881234',
      }),
    ).toMatchObject({ channel: 'whatsapp', whatsappPhone: '50588881234' });
    expect(adaptStoreInvitationFromBackend({ id: 'sin-url' })).toBeNull();
    expect(adaptPublicStoreInvitationFromBackend(PUBLIC_STORE_INVITATION_FIXTURE)).toEqual({
      valid: true,
      companyName: 'Empresa Demo',
      businessName: 'Negocio Principal',
      expiresAt: '2027-01-06T10:00:00.000Z',
    });
    expect(adaptPublicStoreInvitationFromBackend({ valida: false })).toBeNull();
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
