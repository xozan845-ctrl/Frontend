import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom, type Observable } from 'rxjs';
import { CompanyPersonalService } from './company-personal.service';
import { environment } from '../../../../../../environments/environment';
import {
  INCORPORATION_FIXTURE,
  PERSONAL_ASSIGNMENTS_FIXTURE,
  PERSONAL_INVITATIONS_FIXTURE,
  PERSONAL_POSITIONS_FIXTURE,
  PERSONAL_ROLES_FIXTURE,
  PUBLIC_STORE_INVITATION_FIXTURE,
  STORE_INVITATION_FIXTURE,
} from '../../adapters/fixtures/personal.fixture';

const base = 'https://api.test/empresas/e-1';

describe('CompanyPersonalService', () => {
  let service: CompanyPersonalService;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;
  const originalDataSource = environment.apiConfig.dataSource;
  const originalFrontendUrl = environment.frontendUrl;

  const build = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), CompanyPersonalService],
    });
    service = TestBed.inject(CompanyPersonalService);
    httpMock = TestBed.inject(HttpTestingController);
  };

  beforeEach(() => TestBed.resetTestingModule());

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
    environment.apiConfig.dataSource = originalDataSource;
    environment.frontendUrl = originalFrontendUrl;
    httpMock.verify();
  });

  it('debe listar roles, puestos, asignaciones e invitaciones', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let roles = 0;
    let positions = 0;
    let assignments = 0;
    let invitations = 0;

    service.listRoles('e-1').subscribe((items) => (roles = items.length));
    service.listPositions('e-1').subscribe((items) => (positions = items.length));
    service.listAssignments('e-1').subscribe((items) => (assignments = items.length));
    service.listInvitations('e-1').subscribe((items) => (invitations = items.length));

    httpMock.expectOne(`${base}/roles`).flush(PERSONAL_ROLES_FIXTURE);
    httpMock.expectOne(`${base}/puestos`).flush(PERSONAL_POSITIONS_FIXTURE);
    httpMock.expectOne(`${base}/asignaciones-personal`).flush(PERSONAL_ASSIGNMENTS_FIXTURE);
    httpMock.expectOne(`${base}/invitaciones/personal`).flush(PERSONAL_INVITATIONS_FIXTURE);

    expect([roles, positions, assignments, invitations]).toEqual([1, 1, 1, 1]);
  });

  it('debe listar el catálogo de permisos de la empresa', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let permissions: unknown[] = [];

    service.listPermissions('e-1').subscribe((items) => (permissions = items));
    const request = httpMock.expectOne(`${base}/permisos`);
    expect(request.request.method).toBe('GET');
    request.flush({
      data: [
        {
          codigo: 'personal.gestionar',
          modulo: 'identity',
          nombre: 'Gestionar personal',
          descripcion: 'Administrar personal.',
        },
      ],
      meta: {},
    });

    expect(permissions).toEqual([
      {
        code: 'personal.gestionar',
        module: 'identity',
        label: 'Gestionar personal',
        description: 'Administrar personal.',
      },
    ]);
  });

  it('debe crear un rol y actualizar su estado', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let created: unknown;
    let updated: unknown;

    service
      .createRole('e-1', {
        code: 'cajero',
        name: 'Cajero',
        description: 'Caja',
        permissions: ['catalogo.leer'],
        businessId: 'n-1',
      })
      .subscribe((role) => (created = role));
    const createReq = httpMock.expectOne(`${base}/roles`);
    expect(createReq.request.method).toBe('POST');
    expect(createReq.request.body).toEqual({
      codigo: 'cajero',
      nombre: 'Cajero',
      descripcion: 'Caja',
      permisos: { acciones: ['catalogo.leer'] },
      negocio_id: 'n-1',
    });
    createReq.flush(PERSONAL_ROLES_FIXTURE.data[0]);

    service.updateRole('e-1', 'rol-1', { active: false }).subscribe((role) => (updated = role));
    const updateReq = httpMock.expectOne(`${base}/roles/rol-1`);
    expect(updateReq.request.method).toBe('PATCH');
    expect(updateReq.request.body).toEqual({ activo: false });
    updateReq.flush({ ...PERSONAL_ROLES_FIXTURE.data[0], activo: false });

    expect(created).toMatchObject({ id: 'rol-1' });
    expect(updated).toMatchObject({ active: false });

    service
      .updateRole('e-1', 'rol-1', {
        code: 'supervisor',
        name: 'Supervisor',
        description: 'Encargado',
        permissions: ['catalogo.leer', 'ordenes.leer'],
      })
      .subscribe();
    const fullReq = httpMock.expectOne(`${base}/roles/rol-1`);
    expect(fullReq.request.body).toEqual({
      codigo: 'supervisor',
      nombre: 'Supervisor',
      descripcion: 'Encargado',
      permisos: { acciones: ['catalogo.leer', 'ordenes.leer'] },
    });
    fullReq.flush({
      ...PERSONAL_ROLES_FIXTURE.data[0],
      codigo: 'supervisor',
      nombre: 'Supervisor',
    });

    service.deleteRole('e-1', 'rol-1').subscribe((ok) => (updated = ok));
    const deleteReq = httpMock.expectOne(`${base}/roles/rol-1`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ ok: true });
    expect(updated).toBe(true);
  });

  it('debe crear un puesto con tienda y negocio', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let result: unknown;

    service
      .createPosition('e-1', {
        code: 'caja_1',
        name: 'Caja 1',
        type: 'operativo',
        storeId: 'tienda-1',
        businessId: 'n-1',
        metadata: { zona: 'mostrador' },
      })
      .subscribe((position) => (result = position));
    const request = httpMock.expectOne(`${base}/puestos`);
    expect(request.request.body).toEqual({
      codigo: 'caja_1',
      nombre: 'Caja 1',
      tipo: 'operativo',
      tienda_id: 'tienda-1',
      negocio_id: 'n-1',
      metadata: { zona: 'mostrador' },
    });
    request.flush({
      ...PERSONAL_POSITIONS_FIXTURE.data[0],
      metadata: { zona: 'mostrador' },
      tienda_nombre: 'Centro',
    });

    expect(result).toMatchObject({ id: 'puesto-1' });

    let updated: unknown;
    service
      .updatePosition('e-1', 'puesto-1', {
        code: 'caja_2',
        name: 'Caja 2',
        type: 'operativo',
        storeId: null,
        metadata: { zona: 'bodega' },
        active: false,
      })
      .subscribe((position) => (updated = position));
    const updateReq = httpMock.expectOne(`${base}/puestos/puesto-1`);
    expect(updateReq.request.method).toBe('PATCH');
    expect(updateReq.request.body).toEqual({
      codigo: 'caja_2',
      nombre: 'Caja 2',
      tipo: 'operativo',
      tienda_id: null,
      metadata: { zona: 'bodega' },
      activo: false,
    });
    updateReq.flush({ ...PERSONAL_POSITIONS_FIXTURE.data[0], nombre: 'Caja 2', activo: false });
    expect(updated).toMatchObject({ id: 'puesto-1', name: 'Caja 2', active: false });

    let deleted = false;
    service.deletePosition('e-1', 'puesto-1').subscribe((ok) => (deleted = ok));
    const deleteReq = httpMock.expectOne(`${base}/puestos/puesto-1`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ ok: true });
    expect(deleted).toBe(true);
  });

  it('debe actualizar y finalizar asignaciones', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let created: unknown;
    let transferred = false;
    let updated: unknown;
    let deleted = false;

    service
      .createAssignment('e-1', {
        userId: 'usuario-1',
        roleId: 'rol-1',
        storeId: 'tienda-1',
        businessId: 'n-1',
      })
      .subscribe((assignment) => (created = assignment));
    const createReq = httpMock.expectOne(`${base}/asignaciones-personal`);
    expect(createReq.request.method).toBe('POST');
    expect(createReq.request.body).toEqual({
      usuario_id: 'usuario-1',
      rol_empresa_id: 'rol-1',
      tienda_id: 'tienda-1',
      negocio_id: 'n-1',
    });
    createReq.flush(PERSONAL_ASSIGNMENTS_FIXTURE.data[0]);
    expect(created).toMatchObject({ id: 'asignacion-1' });

    service
      .transferAssignment('e-1', 'usuario-1', {
        originBusinessId: 'n-1',
        destinationBusinessId: 'n-2',
        roleId: 'rol-1',
        positionId: 'puesto-1',
      })
      .subscribe((ok) => (transferred = ok));
    const transferReq = httpMock.expectOne(`${base}/personal/usuario-1/transferir`);
    expect(transferReq.request.method).toBe('POST');
    expect(transferReq.request.body).toEqual({
      origen_id: 'n-1',
      destino_id: 'n-2',
      rol_empresa_id: 'rol-1',
      puesto_id: 'puesto-1',
    });
    transferReq.flush({ ok: true });
    expect(transferred).toBe(true);

    service
      .updateAssignment('e-1', 'asignacion-1', {
        roleId: 'rol-1',
        storeId: 'tienda-1',
        positionId: null,
      })
      .subscribe((assignment) => (updated = assignment));
    const updateReq = httpMock.expectOne(`${base}/asignaciones-personal/asignacion-1`);
    expect(updateReq.request.method).toBe('PATCH');
    expect(updateReq.request.body).toEqual({
      rol_empresa_id: 'rol-1',
      tienda_id: 'tienda-1',
      puesto_id: null,
    });
    updateReq.flush(PERSONAL_ASSIGNMENTS_FIXTURE.data[0]);
    expect(updated).toMatchObject({ id: 'asignacion-1' });

    service.deleteAssignment('e-1', 'asignacion-1').subscribe((ok) => (deleted = ok));
    const deleteReq = httpMock.expectOne(`${base}/asignaciones-personal/asignacion-1`);
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush({ ok: true });
    expect(deleted).toBe(true);
  });

  it('debe crear y revocar una invitación', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let created: unknown;
    let revoked = false;

    service
      .createInvitation('e-1', {
        email: 'nuevo@empresa.test',
        name: 'Nuevo',
        type: 'contratacion',
        roleId: 'rol-1',
        storeId: 'tienda-1',
        positionId: 'puesto-1',
        businessId: 'n-1',
        channel: 'whatsapp',
        whatsappPhone: '+505 8888-0000',
      })
      .subscribe((invitation) => (created = invitation));
    const createReq = httpMock.expectOne(`${base}/invitaciones/personal`);
    expect(createReq.request.method).toBe('POST');
    expect(createReq.request.body).toEqual({
      correo: 'nuevo@empresa.test',
      nombre: 'Nuevo',
      tipo: 'contratacion',
      canal: 'whatsapp',
      whatsapp_phone: '+505 8888-0000',
      rol_empresa_id: 'rol-1',
      tienda_id: 'tienda-1',
      puesto_id: 'puesto-1',
      negocio_id: 'n-1',
    });
    createReq.flush(PERSONAL_INVITATIONS_FIXTURE.data[0]);

    let updatedInvitation: unknown;
    service
      .updateInvitation('e-1', 'invitacion-1', {
        name: 'Actualizado',
        type: 'invitacion',
        roleId: 'rol-1',
        storeId: null,
        positionId: 'puesto-1',
      })
      .subscribe((invitation) => (updatedInvitation = invitation));
    const updateInvitationReq = httpMock.expectOne(`${base}/invitaciones/personal/invitacion-1`);
    expect(updateInvitationReq.request.method).toBe('PATCH');
    expect(updateInvitationReq.request.body).toEqual({
      nombre: 'Actualizado',
      tipo: 'invitacion',
      rol_empresa_id: 'rol-1',
      tienda_id: null,
      puesto_id: 'puesto-1',
    });
    updateInvitationReq.flush({
      ...PERSONAL_INVITATIONS_FIXTURE.data[0],
      nombre: 'Actualizado',
    });
    expect(updatedInvitation).toMatchObject({
      id: 'invitacion-1',
      name: 'Actualizado',
    });

    let deletedInvitation = false;
    service.deleteInvitation('e-1', 'invitacion-1').subscribe((ok) => (deletedInvitation = ok));
    const deleteInvitationReq = httpMock.expectOne(`${base}/invitaciones/personal/invitacion-1`);
    expect(deleteInvitationReq.request.method).toBe('DELETE');
    deleteInvitationReq.flush({ ok: true });
    expect(deletedInvitation).toBe(true);

    service.revokeInvitation('e-1', 'invitacion-1').subscribe((ok) => (revoked = ok));
    const revokeReq = httpMock.expectOne(`${base}/invitaciones/personal/invitacion-1/revocar`);
    expect(revokeReq.request.method).toBe('POST');
    revokeReq.flush({ ok: true });

    let resent: unknown;
    service.resendInvitation('e-1', 'invitacion-1').subscribe((value) => (resent = value));
    const resendReq = httpMock.expectOne(`${base}/invitaciones/personal/invitacion-1/reenviar`);
    expect(resendReq.request.method).toBe('POST');
    expect(resendReq.request.body).toEqual({});
    resendReq.flush({
      data: {
        ...PERSONAL_INVITATIONS_FIXTURE.data[0],
        url_invitacion: 'https://app.test/incorporacion/token-2',
        correo_enviado: false,
        canal: 'email',
      },
      meta: {},
    });

    expect(created).toMatchObject({ id: 'invitacion-1' });
    expect(revoked).toBe(true);
    expect(resent).toMatchObject({
      url: 'https://app.test/incorporacion/token-2',
      channel: 'email',
      emailDelivered: false,
    });
  });

  it('debe normalizar el enlace de incorporación devuelto con origen local', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    environment.frontendUrl = 'https://app.test';
    build();
    let url = '';

    service
      .createInvitation('e-1', {
        email: 'nuevo@empresa.test',
        type: 'invitacion',
        roleId: 'rol-1',
        channel: 'whatsapp',
      })
      .subscribe((invitation) => (url = invitation.url ?? ''));

    httpMock.expectOne(`${base}/invitaciones/personal`).flush({
      data: {
        ...PERSONAL_INVITATIONS_FIXTURE.data[0],
        url_invitacion: 'http://localhost:5173/incorporacion/token-1',
      },
      meta: {},
    });

    expect(url).toBe('https://app.test/incorporacion/token-1');
  });

  it('debe consultar y aceptar una incorporación', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let invitation: unknown;
    let session: unknown;

    service.getIncorporation('token-1').subscribe((value) => (invitation = value));
    httpMock.expectOne('https://api.test/incorporaciones/token-1').flush(INCORPORATION_FIXTURE);

    service
      .acceptIncorporation('token-1', { name: 'Nuevo', password: 'secreto123' })
      .subscribe((value) => (session = value));
    const acceptReq = httpMock.expectOne('https://api.test/incorporaciones/token-1/aceptar');
    expect(acceptReq.request.body).toEqual({ nombre: 'Nuevo', contrasena: 'secreto123' });
    acceptReq.flush({
      access_token: 'token',
      refresh_token: 'refresh',
      usuario: {
        id: 'u-1',
        nombre: 'Nuevo',
        correo: 'nuevo@empresa.test',
        rol: 'operativo',
        tenant_id: 'e-1',
        negocio_id: 'n-1',
      },
    });

    let existingSession: unknown;
    service.acceptExistingIncorporation('token-1').subscribe((value) => (existingSession = value));
    const existingReq = httpMock.expectOne(
      'https://api.test/incorporaciones/token-1/aceptar-existente',
    );
    expect(existingReq.request.method).toBe('POST');
    expect(existingReq.request.body).toEqual({});
    existingReq.flush({
      access_token: 'token-2',
      refresh_token: 'refresh-2',
      usuario: {
        id: 'u-2',
        nombre: 'Existente',
        correo: 'existente@empresa.test',
        rol: 'comprador',
        tenant_id: 'e-1',
        negocio_id: 'n-2',
      },
    });

    expect(invitation).toMatchObject({ companyName: 'Empresa Demo' });
    expect(session).toMatchObject({ user: { role: 'operativo', negocioId: 'n-1' } });
    expect(existingSession).toMatchObject({ user: { id: 'u-2', tenantId: 'e-1' } });
  });

  it('debe usar datos mock para todos los métodos', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'mock';
    build();

    const roles = await firstValueFrom(service.listRoles('e-1'));
    const positions = await firstValueFrom(service.listPositions('e-1'));
    const assignments = await firstValueFrom(service.listAssignments('e-1'));
    const invitations = await firstValueFrom(service.listInvitations('e-1'));
    expect(roles.map((role) => role.code)).toEqual(
      expect.arrayContaining(['cajero', 'vendedor', 'empresario']),
    );
    expect(positions).toHaveLength(2);
    expect(assignments.some((assignment) => assignment.status === 'finalizada')).toBe(true);
    expect(invitations.some((invitation) => invitation.status === 'expirada')).toBe(true);
    expect((await firstValueFrom(service.listPermissions('e-1'))).length).toBeGreaterThan(0);
    expect(
      (
        await firstValueFrom(
          service.createRole('e-1', {
            code: 'cajero',
            name: 'Cajero',
            permissions: ['catalogo.leer'],
          }),
        )
      ).code,
    ).toBe('cajero');
    expect(
      (await firstValueFrom(service.updateRole('e-1', 'rol-1', { active: false }))).active,
    ).toBe(false);
    expect(await firstValueFrom(service.deleteRole('e-1', 'rol-1'))).toBe(true);
    expect(
      (await firstValueFrom(service.createPosition('e-1', { code: 'caja_1', name: 'Caja 1' })))
        .code,
    ).toBe('caja_1');
    expect(
      (
        await firstValueFrom(
          service.updatePosition('e-1', 'puesto-1', { name: 'Caja 2', active: false }),
        )
      ).name,
    ).toBe('Caja 2');
    expect(await firstValueFrom(service.deletePosition('e-1', 'puesto-1'))).toBe(true);
    expect(
      (
        await firstValueFrom(
          service.updateAssignment('e-1', 'asignacion-1', { status: 'suspendida' }),
        )
      ).status,
    ).toBe('suspendida');
    expect(await firstValueFrom(service.deleteAssignment('e-1', 'asignacion-1'))).toBe(true);
    expect(
      (
        await firstValueFrom(
          service.createAssignment('e-1', { userId: 'u-1', roleId: 'rol-1', storeId: 't-1' }),
        )
      ).userId,
    ).toBe('u-1');
    expect(
      await firstValueFrom(
        service.transferAssignment('e-1', 'u-1', {
          originBusinessId: 'n-1',
          destinationBusinessId: 'n-2',
          roleId: 'rol-1',
        }),
      ),
    ).toBe(true);
    expect(
      (
        await firstValueFrom(
          service.createInvitation('e-1', {
            email: 'nuevo@empresa.test',
            type: 'invitacion',
            roleId: 'rol-1',
          }),
        )
      ).email,
    ).toBe('nuevo@empresa.test');
    expect(
      (await firstValueFrom(service.updateInvitation('e-1', 'i-1', { name: 'Otro' }))).name,
    ).toBe('Otro');
    expect(await firstValueFrom(service.deleteInvitation('e-1', 'i-1'))).toBe(true);
    expect(await firstValueFrom(service.revokeInvitation('e-1', 'i-1'))).toBe(true);
    expect((await firstValueFrom(service.resendInvitation('e-1', 'i-1'))).channel).toBe('email');
    expect((await firstValueFrom(service.getIncorporation('token'))).valid).toBe(true);
    expect(
      (
        await firstValueFrom(
          service.acceptIncorporation('token', { name: 'Nuevo', password: 'secreto123' }),
        )
      ).user.role,
    ).toBe('operativo');
    expect((await firstValueFrom(service.acceptExistingIncorporation('token'))).user.role).toBe(
      'operativo',
    );

    expect(await firstValueFrom(service.getStoreInvitation('e-1', 'negocio-demo'))).toBeNull();
    const storeInvitation = await firstValueFrom(
      service.createStoreInvitation('e-1', 'negocio-demo'),
    );
    expect(storeInvitation.url).toContain('/crear-tienda/');
    expect((await firstValueFrom(service.getStoreInvitation('e-1', 'negocio-demo')))?.id).toBe(
      storeInvitation.id,
    );
    expect(await firstValueFrom(service.revokeStoreInvitation('e-1', storeInvitation.id))).toBe(
      true,
    );
    expect(await firstValueFrom(service.revokeStoreInvitation('e-1', 'sin-enlace'))).toBe(true);
    const defaultBusinessInvitation = await firstValueFrom(service.createStoreInvitation('e-1'));
    expect(defaultBusinessInvitation.businessId).toBe('negocio-demo');
    expect((await firstValueFrom(service.getPublicStoreInvitation('token'))).valid).toBe(true);
    expect(
      (
        await firstValueFrom(
          service.acceptStoreInvitation('token', {
            email: 'vendedor@demo.test',
            name: 'Vendedor',
            password: 'ClaveSegura2026!',
          }),
        )
      ).user.role,
    ).toBe('vendedor');
    expect((await firstValueFrom(service.acceptExistingStoreInvitation('token'))).user.role).toBe(
      'vendedor',
    );
  });

  it('debe listar, crear y revocar el enlace para crear tienda', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let current: unknown;

    service
      .getStoreInvitation('e-1', 'negocio-1')
      .subscribe((invitation) => (current = invitation));
    const listReq = httpMock.expectOne(
      'https://api.test/empresas/e-1/invitaciones/tienda?negocio_id=negocio-1',
    );
    expect(listReq.request.method).toBe('GET');
    listReq.flush(STORE_INVITATION_FIXTURE);
    expect(current).toMatchObject({ id: 'enlace-1', businessId: 'negocio-1' });

    let created: unknown;
    service
      .createStoreInvitation('e-1', 'negocio-1')
      .subscribe((invitation) => (created = invitation));
    const createReq = httpMock.expectOne('https://api.test/empresas/e-1/invitaciones/tienda');
    expect(createReq.request.method).toBe('POST');
    expect(createReq.request.body).toEqual({ negocio_id: 'negocio-1' });
    createReq.flush({
      data: {
        ...STORE_INVITATION_FIXTURE.data[0],
        id: 'enlace-2',
        url_invitacion: 'http://localhost:5173/crear-tienda/token-2',
      },
    });
    expect(created).toMatchObject({
      id: 'enlace-2',
      url: `${environment.frontendUrl}/crear-tienda/token-2`,
    });

    let revoked = false;
    service.revokeStoreInvitation('e-1', 'enlace-2').subscribe((ok) => (revoked = ok));
    const revokeReq = httpMock.expectOne(
      'https://api.test/empresas/e-1/invitaciones/tienda/enlace-2/revocar',
    );
    expect(revokeReq.request.method).toBe('POST');
    revokeReq.flush({ ok: true });
    expect(revoked).toBe(true);
  });

  it('debe seleccionar el enlace activo o el primero y omitir negocio opcional', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let current: unknown = 'pendiente';
    service.getStoreInvitation('e-1').subscribe((invitation) => (current = invitation));
    httpMock.expectOne('https://api.test/empresas/e-1/invitaciones/tienda').flush({ data: [] });
    expect(current).toBeNull();

    let fallback: unknown;
    service.getStoreInvitation('e-1').subscribe((invitation) => (fallback = invitation));
    httpMock.expectOne('https://api.test/empresas/e-1/invitaciones/tienda').flush({
      data: [
        { ...STORE_INVITATION_FIXTURE.data[0], id: 'enlace-vencido', estado: 'revocada' },
        { ...STORE_INVITATION_FIXTURE.data[0], id: 'enlace-activo', estado: 'activa' },
      ],
    });
    expect(fallback).toMatchObject({ id: 'enlace-activo' });

    let fallbackOnly: unknown;
    service.getStoreInvitation('e-1').subscribe((invitation) => (fallbackOnly = invitation));
    httpMock.expectOne('https://api.test/empresas/e-1/invitaciones/tienda').flush({
      data: [{ ...STORE_INVITATION_FIXTURE.data[0], id: 'enlace-unico', estado: 'revocada' }],
    });
    expect(fallbackOnly).toMatchObject({ id: 'enlace-unico', status: 'revocada' });

    let created: unknown;
    service.createStoreInvitation('e-1').subscribe((invitation) => (created = invitation));
    const createReq = httpMock.expectOne('https://api.test/empresas/e-1/invitaciones/tienda');
    expect(createReq.request.body).toEqual({});
    createReq.flush({ data: STORE_INVITATION_FIXTURE.data[0] });
    expect(created).toMatchObject({ id: 'enlace-1' });
  });

  it('debe consultar y aceptar el enlace público para crear tienda', () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();
    let publicInvitation: unknown;
    let createdSession: unknown;
    let existingSession: unknown;

    service
      .getPublicStoreInvitation('token-tienda')
      .subscribe((invitation) => (publicInvitation = invitation));
    const publicReq = httpMock.expectOne('https://api.test/incorporaciones/tienda/token-tienda');
    expect(publicReq.request.method).toBe('GET');
    publicReq.flush(PUBLIC_STORE_INVITATION_FIXTURE);
    expect(publicInvitation).toMatchObject({
      valid: true,
      companyName: 'Empresa Demo',
      businessName: 'Negocio Principal',
    });

    service
      .acceptStoreInvitation('token-tienda', {
        email: 'vendedor@empresa.test',
        name: 'Vendedor',
        password: 'ClaveSegura2026!',
      })
      .subscribe((session) => (createdSession = session));
    const acceptReq = httpMock.expectOne(
      'https://api.test/incorporaciones/tienda/token-tienda/aceptar',
    );
    expect(acceptReq.request.method).toBe('POST');
    expect(acceptReq.request.body).toEqual({
      correo: 'vendedor@empresa.test',
      nombre: 'Vendedor',
      contrasena: 'ClaveSegura2026!',
    });
    acceptReq.flush({
      access_token: 'token-vendedor',
      usuario: {
        id: 'u-vendedor',
        nombre: 'Vendedor',
        correo: 'vendedor@empresa.test',
        rol: 'vendedor',
        tenant_id: 'e-1',
        negocio_id: 'n-1',
      },
    });
    expect(createdSession).toMatchObject({
      user: { role: 'vendedor', tenantId: 'e-1', negocioId: 'n-1' },
    });

    service
      .acceptExistingStoreInvitation('token-tienda')
      .subscribe((session) => (existingSession = session));
    const existingReq = httpMock.expectOne(
      'https://api.test/incorporaciones/tienda/token-tienda/aceptar-existente',
    );
    expect(existingReq.request.method).toBe('POST');
    existingReq.flush({
      access_token: 'token-vendedor',
      usuario: { id: 'u-vendedor', correo: 'vendedor@empresa.test', rol: 'vendedor' },
    });
    expect(existingSession).toMatchObject({ user: { role: 'vendedor' } });
  });

  it('debe conservar estado mutable en mock para roles, puestos y equipo', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'mock';
    build();

    const updatedRole = await firstValueFrom(
      service.updateRole('e-1', 'rol-demo', {
        code: 'cajero_senior',
        name: 'Cajero Senior',
        description: 'Caja senior',
        permissions: ['catalogo.leer'],
        active: false,
      }),
    );
    expect(updatedRole).toMatchObject({
      code: 'cajero_senior',
      name: 'Cajero Senior',
      description: 'Caja senior',
      permissions: ['catalogo.leer'],
      active: false,
    });
    expect(
      (await firstValueFrom(service.listRoles('e-1'))).find((role) => role.id === 'rol-demo'),
    ).toMatchObject({ code: 'cajero_senior', active: false });

    const defaultRole = await firstValueFrom(service.updateRole('e-1', 'rol-x', {}));
    expect(defaultRole).toMatchObject({
      code: 'rol-x',
      name: 'rol-x',
      description: '',
      permissions: [],
      active: true,
    });
    await firstValueFrom(service.deleteRole('e-1', 'rol-supervisor'));
    expect(
      (await firstValueFrom(service.listRoles('e-1'))).some((role) => role.id === 'rol-supervisor'),
    ).toBe(false);

    const positions = await firstValueFrom(service.listPositions('e-1'));
    expect(positions).toHaveLength(2);
    expect(positions[0].metadata).toEqual({ zona: 'mostrador' });
    const createdPosition = await firstValueFrom(
      service.createPosition('e-1', {
        code: 'soporte',
        name: 'Soporte',
        type: 'ventas',
        storeId: 'tienda-demo',
        businessId: 'negocio-demo',
        metadata: { zona: 'soporte' },
      }),
    );
    expect(createdPosition).toMatchObject({
      type: 'ventas',
      storeName: 'Tienda Demo',
      metadata: { zona: 'soporte' },
    });
    const updatedPosition = await firstValueFrom(
      service.updatePosition('e-1', createdPosition.id, {
        code: 'soporte_2',
        name: 'Soporte 2',
        type: 'logistico',
        storeId: 'tienda-norte',
        metadata: { zona: 'bodega' },
        active: false,
      }),
    );
    expect(updatedPosition).toMatchObject({
      code: 'soporte_2',
      name: 'Soporte 2',
      type: 'logistico',
      storeId: 'tienda-norte',
      storeName: 'Tienda Norte',
      metadata: { zona: 'bodega' },
      active: false,
    });
    expect(
      (await firstValueFrom(service.updatePosition('e-1', createdPosition.id, { metadata: null })))
        .metadata,
    ).toBeNull();
    const defaultPosition = await firstValueFrom(service.updatePosition('e-1', 'puesto-x', {}));
    expect(defaultPosition).toMatchObject({
      code: 'puesto-x',
      name: 'puesto-x',
      type: 'operativo',
      storeId: null,
      metadata: null,
      active: true,
    });
    await firstValueFrom(service.deletePosition('e-1', createdPosition.id));
    expect(
      (await firstValueFrom(service.listPositions('e-1'))).some(
        (position) => position.id === createdPosition.id,
      ),
    ).toBe(false);

    const createdAssignment = await firstValueFrom(
      service.createAssignment('e-1', {
        userId: 'staff-ana',
        roleId: 'rol-vendedor',
        storeId: 'tienda-demo',
        positionId: 'puesto-demo',
        businessId: 'negocio-demo',
      }),
    );
    expect(createdAssignment).toMatchObject({
      userName: 'Ana Pérez',
      userEmail: 'ana@empresa.test',
      roleCode: 'vendedor',
      roleName: 'Vendedor de mostrador',
      storeName: 'Tienda Demo',
      positionName: 'Caja 1',
    });
    expect(createdAssignment.startAt).toEqual(expect.any(String));

    const unknownMemberAssignment = await firstValueFrom(
      service.createAssignment('e-1', {
        userId: 'nadie',
        roleId: 'rol-x',
        storeId: 'tienda-norte',
        positionId: 'puesto-x',
      }),
    );
    expect(unknownMemberAssignment).toMatchObject({
      userName: 'Persona Demo',
      userEmail: 'persona@demo.test',
      roleCode: 'rol-x',
      roleName: 'Rol demo',
      storeName: 'Tienda Norte',
      positionName: null,
    });
    const withoutStore = await firstValueFrom(
      service.createAssignment('e-1', {
        userId: 'nadie-2',
        roleId: 'rol-demo',
        storeId: 'tienda-x',
        positionId: null,
      }),
    );
    expect(withoutStore.storeName).toBeNull();

    expect(
      await firstValueFrom(
        service.transferAssignment('e-1', 'staff-ana', {
          originBusinessId: 'negocio-demo',
          destinationBusinessId: 'negocio-norte',
          roleId: 'rol-demo',
          storeId: 'tienda-norte',
          positionId: 'puesto-bodega',
        }),
      ),
    ).toBe(true);
    expect(
      (await firstValueFrom(service.listAssignments('e-1'))).find(
        (assignment) => assignment.id === 'asignacion-ana',
      ),
    ).toMatchObject({
      businessId: 'negocio-norte',
      roleId: 'rol-demo',
      roleName: 'Cajero Senior',
      storeId: 'tienda-norte',
      storeName: 'Tienda Norte',
      positionId: 'puesto-bodega',
      positionName: 'Bodega',
    });
    await firstValueFrom(
      service.transferAssignment('e-1', 'staff-ana', {
        originBusinessId: 'negocio-norte',
        destinationBusinessId: 'negocio-demo',
        roleId: 'rol-vendedor',
      }),
    );
    expect(
      (await firstValueFrom(service.listAssignments('e-1'))).find(
        (assignment) => assignment.id === 'asignacion-ana',
      ),
    ).toMatchObject({
      businessId: 'negocio-demo',
      storeId: null,
      storeName: null,
      positionId: null,
      positionName: null,
    });

    const updatedAssignment = await firstValueFrom(
      service.updateAssignment('e-1', 'asignacion-luis', {
        roleId: 'rol-vendedor',
        storeId: 'tienda-demo',
        positionId: 'puesto-demo',
        status: 'suspendida',
      }),
    );
    expect(updatedAssignment).toMatchObject({
      roleCode: 'vendedor',
      roleName: 'Vendedor de mostrador',
      storeName: 'Tienda Demo',
      positionId: 'puesto-demo',
      positionName: 'Caja 1',
      status: 'suspendida',
    });
    expect(updatedAssignment.endAt).toBeNull();
    const finalizedAssignment = await firstValueFrom(
      service.updateAssignment('e-1', 'asignacion-luis', { status: 'finalizada' }),
    );
    expect(finalizedAssignment.status).toBe('finalizada');
    expect(finalizedAssignment.endAt).toEqual(expect.any(String));

    const defaultAssignment = await firstValueFrom(
      service.updateAssignment('e-1', 'asignacion-x', {
        roleId: 'rol-demo',
        storeId: 'tienda-demo',
        positionId: 'puesto-demo',
        status: 'finalizada',
      }),
    );
    expect(defaultAssignment).toMatchObject({
      storeName: 'Tienda Demo',
      positionName: 'Caja 1',
      status: 'finalizada',
    });
    expect(defaultAssignment.endAt).toEqual(expect.any(String));

    await firstValueFrom(service.deleteAssignment('e-1', 'asignacion-owner'));
    expect(
      (await firstValueFrom(service.listAssignments('e-1'))).find(
        (assignment) => assignment.id === 'asignacion-owner',
      ),
    ).toMatchObject({
      status: 'finalizada',
      endAt: expect.any(String),
    });
  });

  it('debe conservar estado mutable en mock para invitaciones', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'mock';
    build();

    const emailInvitation = await firstValueFrom(
      service.createInvitation('e-1', {
        email: 'correo@empresa.test',
        name: 'Correo',
        type: 'invitacion',
        roleId: 'rol-vendedor',
        storeId: 'tienda-demo',
        positionId: 'puesto-demo',
        businessId: 'negocio-demo',
        channel: 'email',
      }),
    );
    expect(emailInvitation).toMatchObject({
      email: 'correo@empresa.test',
      name: 'Correo',
      roleName: 'Vendedor de mostrador',
      channel: 'email',
      emailDelivered: true,
      status: 'pendiente',
    });
    expect(emailInvitation.url).toContain('/incorporacion/token-');

    const whatsappInvitation = await firstValueFrom(
      service.createInvitation('e-1', {
        email: 'ws@empresa.test',
        type: 'contratacion',
        roleId: 'rol-demo',
        channel: 'whatsapp',
      }),
    );
    expect(whatsappInvitation).toMatchObject({
      name: '',
      channel: 'whatsapp',
      storeId: null,
    });
    expect(whatsappInvitation.emailDelivered).toBeUndefined();

    const updatedInvitation = await firstValueFrom(
      service.updateInvitation('e-1', 'invitacion-demo', {
        name: null,
        type: 'contratacion',
        roleId: 'rol-vendedor',
        storeId: 'tienda-norte',
        positionId: 'puesto-demo',
      }),
    );
    expect(updatedInvitation).toMatchObject({
      name: '',
      type: 'contratacion',
      roleId: 'rol-vendedor',
      roleName: 'Vendedor de mostrador',
      storeId: 'tienda-norte',
      positionId: 'puesto-demo',
    });

    const defaultInvitation = await firstValueFrom(
      service.updateInvitation('e-1', 'inv-x', {
        name: 'X',
        type: 'contratacion',
        roleId: 'rol-demo',
        storeId: 'tienda-demo',
        positionId: 'puesto-demo',
      }),
    );
    expect(defaultInvitation).toMatchObject({
      email: 'nuevo@empresa.test',
      name: 'X',
      type: 'contratacion',
      roleId: 'rol-demo',
      storeId: 'tienda-demo',
      positionId: 'puesto-demo',
    });

    await firstValueFrom(service.revokeInvitation('e-1', 'invitacion-vencida'));
    expect(
      (await firstValueFrom(service.listInvitations('e-1'))).find(
        (invitation) => invitation.id === 'invitacion-vencida',
      )?.status,
    ).toBe('revocada');

    const resent = await firstValueFrom(service.resendInvitation('e-1', 'invitacion-vencida'));
    expect(resent).toMatchObject({
      id: 'invitacion-vencida',
      status: 'pendiente',
      channel: 'whatsapp',
    });
    expect(resent.url).toContain('token-invitacion-vencida-');
    expect(
      (await firstValueFrom(service.listInvitations('e-1'))).find(
        (invitation) => invitation.id === 'invitacion-vencida',
      )?.status,
    ).toBe('pendiente');

    await firstValueFrom(service.deleteInvitation('e-1', 'invitacion-demo'));
    expect(
      (await firstValueFrom(service.listInvitations('e-1'))).some(
        (invitation) => invitation.id === 'invitacion-demo',
      ),
    ).toBe(false);
  });

  it('debe fallar sin apiUrl en todos los métodos', async () => {
    environment.apiUrl = '';
    environment.apiConfig.dataSource = 'api';
    build();

    const calls: Array<() => Observable<unknown>> = [
      () => service.listRoles('e-1'),
      () => service.listPositions('e-1'),
      () => service.listAssignments('e-1'),
      () => service.listInvitations('e-1'),
      () => service.listPermissions('e-1'),
      () =>
        service.createRole('e-1', {
          code: 'cajero',
          name: 'Cajero',
          permissions: ['catalogo.leer'],
        }),
      () => service.updateRole('e-1', 'rol-1', { active: true }),
      () => service.deleteRole('e-1', 'rol-1'),
      () => service.createPosition('e-1', { code: 'caja_1', name: 'Caja 1' }),
      () => service.updatePosition('e-1', 'puesto-1', { name: 'Caja 2' }),
      () => service.deletePosition('e-1', 'puesto-1'),
      () =>
        service.createAssignment('e-1', {
          userId: 'u-1',
          roleId: 'rol-1',
          storeId: 't-1',
        }),
      () =>
        service.transferAssignment('e-1', 'u-1', {
          originBusinessId: 'n-1',
          destinationBusinessId: 'n-2',
          roleId: 'rol-1',
        }),
      () => service.updateAssignment('e-1', 'asignacion-1', { roleId: 'rol-1' }),
      () => service.deleteAssignment('e-1', 'asignacion-1'),
      () =>
        service.createInvitation('e-1', {
          email: 'nuevo@empresa.test',
          type: 'invitacion',
          roleId: 'rol-1',
        }),
      () => service.updateInvitation('e-1', 'i-1', { name: 'Otro' }),
      () => service.deleteInvitation('e-1', 'i-1'),
      () => service.revokeInvitation('e-1', 'i-1'),
      () => service.resendInvitation('e-1', 'i-1'),
      () => service.getIncorporation('token'),
      () => service.acceptIncorporation('token', { name: 'Nuevo', password: 'secreto123' }),
      () => service.acceptExistingIncorporation('token'),
      () => service.getStoreInvitation('e-1', 'n-1'),
      () => service.createStoreInvitation('e-1', 'n-1'),
      () => service.revokeStoreInvitation('e-1', 'enlace-1'),
      () => service.getPublicStoreInvitation('token-tienda'),
      () =>
        service.acceptStoreInvitation('token-tienda', {
          email: 'vendedor@empresa.test',
          name: 'Vendedor',
          password: 'ClaveSegura2026!',
        }),
      () => service.acceptExistingStoreInvitation('token-tienda'),
    ];
    for (const call of calls) {
      await expect(firstValueFrom(call())).rejects.toThrow('apiUrl no configurado');
    }
  });

  it('debe rechazar respuestas inválidas al crear o consultar', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();

    const createdRole = firstValueFrom(
      service.createRole('e-1', { code: 'cajero', name: 'Cajero', permissions: ['catalogo.leer'] }),
    );
    httpMock.expectOne(`${base}/roles`).flush({});
    await expect(createdRole).rejects.toThrow('No se pudo interpretar el rol creado.');

    const createdPosition = firstValueFrom(
      service.createPosition('e-1', { code: 'caja_1', name: 'Caja 1' }),
    );
    httpMock.expectOne(`${base}/puestos`).flush({});
    await expect(createdPosition).rejects.toThrow('No se pudo interpretar el puesto creado.');

    const createdInvitation = firstValueFrom(
      service.createInvitation('e-1', {
        email: 'nuevo@empresa.test',
        type: 'invitacion',
        roleId: 'rol-1',
      }),
    );
    httpMock.expectOne(`${base}/invitaciones/personal`).flush({});
    await expect(createdInvitation).rejects.toThrow('No se pudo interpretar la invitación creada.');

    const createdAssignment = firstValueFrom(
      service.createAssignment('e-1', { userId: 'u-1', roleId: 'rol-1', storeId: 't-1' }),
    );
    httpMock.expectOne(`${base}/asignaciones-personal`).flush({});
    await expect(createdAssignment).rejects.toThrow('No se pudo interpretar la asignación creada.');

    const resent = firstValueFrom(service.resendInvitation('e-1', 'inv-1'));
    httpMock.expectOne(`${base}/invitaciones/personal/inv-1/reenviar`).flush({});
    await expect(resent).rejects.toThrow('No se pudo interpretar la invitación reenviada.');

    const incorporation = firstValueFrom(service.getIncorporation('token'));
    httpMock.expectOne('https://api.test/incorporaciones/token').flush({});
    await expect(incorporation).rejects.toThrow('No se pudo interpretar la invitación.');

    const createdStoreInvitation = firstValueFrom(service.createStoreInvitation('e-1', 'n-1'));
    httpMock.expectOne(`${base}/invitaciones/tienda`).flush({});
    await expect(createdStoreInvitation).rejects.toThrow(
      'No se pudo interpretar el enlace para crear tienda.',
    );

    const publicStoreInvitation = firstValueFrom(service.getPublicStoreInvitation('token'));
    httpMock.expectOne('https://api.test/incorporaciones/tienda/token').flush({ valida: false });
    await expect(publicStoreInvitation).rejects.toThrow('El enlace no es válido.');
  });

  it('debe traducir los errores de cada operación', async () => {
    environment.apiUrl = 'https://api.test';
    environment.apiConfig.dataSource = 'api';
    build();

    const cases: Array<[() => Observable<unknown>, string, string]> = [
      [
        () => service.listPermissions('e-1'),
        `${base}/permisos`,
        'No se pudieron cargar los permisos.',
      ],
      [() => service.listRoles('e-1'), `${base}/roles`, 'No se pudieron cargar los roles.'],
      [() => service.listPositions('e-1'), `${base}/puestos`, 'No se pudieron cargar los puestos.'],
      [
        () => service.listAssignments('e-1'),
        `${base}/asignaciones-personal`,
        'No se pudieron cargar las asignaciones.',
      ],
      [
        () => service.listInvitations('e-1'),
        `${base}/invitaciones/personal`,
        'No se pudieron cargar las invitaciones.',
      ],
      [
        () =>
          service.createRole('e-1', {
            code: 'cajero',
            name: 'Cajero',
            permissions: ['catalogo.leer'],
          }),
        `${base}/roles`,
        'No se pudo crear el rol.',
      ],
      [
        () => service.updateRole('e-1', 'rol-1', { active: true }),
        `${base}/roles/rol-1`,
        'No se pudo actualizar el rol.',
      ],
      [
        () => service.deleteRole('e-1', 'rol-1'),
        `${base}/roles/rol-1`,
        'No se pudo eliminar el rol.',
      ],
      [
        () => service.createPosition('e-1', { code: 'caja_1', name: 'Caja 1' }),
        `${base}/puestos`,
        'No se pudo crear el puesto.',
      ],
      [
        () => service.updatePosition('e-1', 'puesto-1', { name: 'Caja 2' }),
        `${base}/puestos/puesto-1`,
        'No se pudo actualizar el puesto.',
      ],
      [
        () => service.deletePosition('e-1', 'puesto-1'),
        `${base}/puestos/puesto-1`,
        'No se pudo eliminar el puesto.',
      ],
      [
        () =>
          service.createAssignment('e-1', {
            userId: 'u-1',
            roleId: 'rol-1',
            storeId: 't-1',
          }),
        `${base}/asignaciones-personal`,
        'No se pudo crear la asignación.',
      ],
      [
        () =>
          service.transferAssignment('e-1', 'u-1', {
            originBusinessId: 'n-1',
            destinationBusinessId: 'n-2',
            roleId: 'rol-1',
          }),
        `${base}/personal/u-1/transferir`,
        'No se pudo transferir la asignación.',
      ],
      [
        () => service.updateAssignment('e-1', 'asignacion-1', { roleId: 'rol-1' }),
        `${base}/asignaciones-personal/asignacion-1`,
        'No se pudo actualizar la asignación.',
      ],
      [
        () => service.deleteAssignment('e-1', 'asignacion-1'),
        `${base}/asignaciones-personal/asignacion-1`,
        'No se pudo finalizar la asignación.',
      ],
      [
        () =>
          service.createInvitation('e-1', {
            email: 'nuevo@empresa.test',
            type: 'invitacion',
            roleId: 'rol-1',
          }),
        `${base}/invitaciones/personal`,
        'No se pudo crear la invitación.',
      ],
      [
        () => service.updateInvitation('e-1', 'i-1', { name: 'Otro' }),
        `${base}/invitaciones/personal/i-1`,
        'No se pudo actualizar la invitación.',
      ],
      [
        () => service.deleteInvitation('e-1', 'i-1'),
        `${base}/invitaciones/personal/i-1`,
        'No se pudo eliminar la invitación.',
      ],
      [
        () => service.revokeInvitation('e-1', 'i-1'),
        `${base}/invitaciones/personal/i-1/revocar`,
        'No se pudo revocar la invitación.',
      ],
      [
        () => service.resendInvitation('e-1', 'i-1'),
        `${base}/invitaciones/personal/i-1/reenviar`,
        'No se pudo reenviar la invitación.',
      ],
      [
        () => service.getIncorporation('token'),
        'https://api.test/incorporaciones/token',
        'La invitación no existe o ya expiró.',
      ],
      [
        () => service.acceptIncorporation('token', { name: 'Nuevo', password: 'secreto123' }),
        'https://api.test/incorporaciones/token/aceptar',
        'No se pudo aceptar la incorporación.',
      ],
      [
        () => service.acceptExistingIncorporation('token'),
        'https://api.test/incorporaciones/token/aceptar-existente',
        'No se pudo aceptar la incorporación con tu cuenta.',
      ],
      [
        () => service.getStoreInvitation('e-1'),
        `${base}/invitaciones/tienda`,
        'No se pudo cargar el enlace para crear tienda.',
      ],
      [
        () => service.createStoreInvitation('e-1'),
        `${base}/invitaciones/tienda`,
        'No se pudo generar el enlace para crear tienda.',
      ],
      [
        () => service.revokeStoreInvitation('e-1', 'enlace-1'),
        `${base}/invitaciones/tienda/enlace-1/revocar`,
        'No se pudo revocar el enlace para crear tienda.',
      ],
      [
        () => service.getPublicStoreInvitation('token-tienda'),
        'https://api.test/incorporaciones/tienda/token-tienda',
        'El enlace no es válido o expiró.',
      ],
      [
        () =>
          service.acceptStoreInvitation('token-tienda', {
            email: 'vendedor@empresa.test',
            name: 'Vendedor',
            password: 'ClaveSegura2026!',
          }),
        'https://api.test/incorporaciones/tienda/token-tienda/aceptar',
        'No se pudo crear tu cuenta con este enlace.',
      ],
      [
        () => service.acceptExistingStoreInvitation('token-tienda'),
        'https://api.test/incorporaciones/tienda/token-tienda/aceptar-existente',
        'No se pudo aceptar el enlace con tu cuenta.',
      ],
    ];

    for (const [call, url, message] of cases) {
      const promise = firstValueFrom(call());
      httpMock.expectOne(url).flush({}, { status: 500, statusText: 'Server Error' });
      await expect(promise).rejects.toThrow(message);
    }
  });
});
