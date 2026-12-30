import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { firstValueFrom, of, throwError } from 'rxjs';
import { CompanyPersonalStore } from './company-personal.store';
import { CompanyPersonalService } from '../../services/company-personal/company-personal.service';
import { NotificationService } from '@core/services/notification/notification.service';
import { AuthStore } from '@domains/session/public-api';
import type {
  CompanyAssignment,
  CompanyInvitation,
  CompanyPosition,
  CompanyRole,
  PersonalPermission,
  StoreInvitation,
} from '../../models/personal.model';

const role: CompanyRole = {
  id: 'rol-1',
  code: 'cajero',
  name: 'Cajero',
  description: '',
  permissions: ['catalogo.leer'],
  businessId: null,
  active: true,
};

const position: CompanyPosition = {
  id: 'puesto-1',
  code: 'caja_1',
  name: 'Caja 1',
  type: 'operativo',
  storeId: null,
  businessId: null,
  active: true,
};

const assignment: CompanyAssignment = {
  id: 'asignacion-1',
  userId: 'u-1',
  userName: 'Ana',
  userEmail: 'ana@test',
  roleId: 'rol-1',
  roleCode: 'cajero',
  roleName: 'Cajero',
  storeId: null,
  storeName: null,
  positionId: null,
  positionName: null,
  businessId: null,
  status: 'activa',
  startAt: null,
  endAt: null,
};

const invitation: CompanyInvitation = {
  id: 'inv-1',
  email: 'nuevo@test',
  name: 'Nuevo',
  type: 'invitacion',
  roleId: 'rol-1',
  roleName: 'Cajero',
  storeId: null,
  positionId: null,
  businessId: null,
  status: 'pendiente',
  expiresAt: null,
  createdAt: null,
  url: 'https://app.test/incorporacion/token',
};

const storeInvitation: StoreInvitation = {
  id: 'enlace-1',
  businessId: 'n-1',
  status: 'activa',
  expiresAt: '2027-01-06T10:00:00.000Z',
  createdAt: '2026-12-30T10:00:00.000Z',
  url: 'https://app.test/crear-tienda/token',
  uses: 0,
};

describe('CompanyPersonalStore', () => {
  const permission: PersonalPermission = {
    code: 'personal.leer',
    module: 'Personal',
    label: 'Leer personal',
    description: 'Consultar personal.',
  };
  const service = {
    listPermissions: vi.fn(() => of([permission])),
    listRoles: vi.fn(() => of([role])),
    listPositions: vi.fn(() => of([position])),
    listAssignments: vi.fn(() => of([assignment])),
    listInvitations: vi.fn(() => of([invitation])),
    createRole: vi.fn(() => of(role)),
    updateRole: vi.fn(() => of({ ...role, active: false })),
    deleteRole: vi.fn(() => of(true)),
    createPosition: vi.fn(() => of(position)),
    updatePosition: vi.fn(() => of(position)),
    deletePosition: vi.fn(() => of(true)),
    createAssignment: vi.fn(() => of(assignment)),
    updateAssignment: vi.fn(() => of(assignment)),
    transferAssignment: vi.fn(() => of(true)),
    deleteAssignment: vi.fn(() => of(true)),
    createInvitation: vi.fn(() => of(invitation)),
    updateInvitation: vi.fn(() => of(invitation)),
    resendInvitation: vi.fn(() => of({ ...invitation, url: 'https://app.test/incorporacion/new' })),
    deleteInvitation: vi.fn(() => of(true)),
    revokeInvitation: vi.fn(() => of(true)),
    getStoreInvitation: vi.fn(() => of(storeInvitation)),
    createStoreInvitation: vi.fn(() => of(storeInvitation)),
    revokeStoreInvitation: vi.fn(() => of(true)),
  };
  const notifications = { showSuccess: vi.fn(), showError: vi.fn() };
  const authUser = signal({
    id: 'u-1',
    name: 'Eva',
    email: 'eva@test',
    role: 'empresario',
    tenantId: 'e-1',
  });

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        CompanyPersonalStore,
        { provide: CompanyPersonalService, useValue: service },
        { provide: NotificationService, useValue: notifications },
        { provide: AuthStore, useValue: { user: authUser.asReadonly() } },
      ],
    });
    return TestBed.inject(CompanyPersonalStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    authUser.set({
      id: 'u-1',
      name: 'Eva',
      email: 'eva@test',
      role: 'empresario',
      tenantId: 'e-1',
    });
    TestBed.resetTestingModule();
  });

  it('debe cargar roles, puestos, asignaciones e invitaciones', async () => {
    const store = setup();

    await firstValueFrom(store.load('e-1'));

    expect(store.permissions()).toEqual([permission]);
    expect(store.roles()).toHaveLength(1);
    expect(store.positions()).toHaveLength(1);
    expect(store.assignments()).toHaveLength(1);
    expect(store.invitations()).toHaveLength(1);
    expect(store.loading()).toBe(false);
    expect(store.error()).toBeNull();
  });

  it('debe derivar historial y miembros únicos de las asignaciones', async () => {
    const finalized: CompanyAssignment = {
      ...assignment,
      id: 'asignacion-2',
      status: 'finalizada',
      endAt: '2026-12-01T10:00:00.000Z',
    };
    const second: CompanyAssignment = {
      ...assignment,
      id: 'asignacion-3',
      roleId: 'rol-2',
      roleName: 'Supervisor',
    };
    service.listAssignments.mockReturnValueOnce(of([assignment, finalized, second]));
    const store = setup();

    await firstValueFrom(store.load('e-1'));

    expect(store.historyAssignments()).toEqual([finalized]);
    expect(store.memberOptions()).toEqual([{ userId: 'u-1', name: 'Ana', email: 'ana@test' }]);
  });

  it('debe crear, transferir, suspender y reenviar desde el store', async () => {
    const store = setup();
    service.listAssignments.mockReturnValue(of([assignment]));

    const created = await firstValueFrom(
      store.createAssignment('e-1', {
        userId: 'u-1',
        roleId: 'rol-1',
        storeId: 't-1',
      }),
    );
    expect(created?.id).toBe('asignacion-1');
    expect(service.createAssignment).toHaveBeenCalledWith('e-1', {
      userId: 'u-1',
      roleId: 'rol-1',
      storeId: 't-1',
    });

    const transferred = await firstValueFrom(
      store.transferAssignment('e-1', 'u-1', {
        originBusinessId: 'n-1',
        destinationBusinessId: 'n-2',
        roleId: 'rol-1',
      }),
    );
    expect(transferred).toBe(true);
    expect(service.transferAssignment).toHaveBeenCalledWith('e-1', 'u-1', {
      originBusinessId: 'n-1',
      destinationBusinessId: 'n-2',
      roleId: 'rol-1',
    });

    const suspended = await firstValueFrom(
      store.setAssignmentStatus('e-1', 'asignacion-1', 'suspendida'),
    );
    expect(suspended?.id).toBe('asignacion-1');
    expect(service.updateAssignment).toHaveBeenCalledWith('e-1', 'asignacion-1', {
      status: 'suspendida',
    });

    const resent = await firstValueFrom(store.resendInvitation('e-1', 'inv-1'));
    expect(resent?.url).toBe('https://app.test/incorporacion/new');
    expect(service.resendInvitation).toHaveBeenCalledWith('e-1', 'inv-1');
    expect(store.lastInvitation()?.id).toBe('inv-1');
  });

  it('debe crear un rol y recargar la lista', async () => {
    const store = setup();

    const created = await firstValueFrom(
      store.createRole('e-1', {
        code: 'cajero',
        name: 'Cajero',
        permissions: ['catalogo.leer'],
      }),
    );

    expect(service.createRole).toHaveBeenCalled();
    expect(service.listRoles).toHaveBeenCalledWith('e-1');
    expect(created?.id).toBe('rol-1');
    expect(store.saving()).toBe(false);
    expect(notifications.showSuccess).toHaveBeenCalled();
  });

  it('debe activar o desactivar un rol', async () => {
    const store = setup();

    const updated = await firstValueFrom(store.toggleRole('e-1', 'rol-1', false));

    expect(service.updateRole).toHaveBeenCalledWith('e-1', 'rol-1', { active: false });
    expect(updated?.active).toBe(false);
    expect(store.saving()).toBe(false);
  });

  it('debe editar y eliminar roles, puestos, asignaciones e invitaciones', async () => {
    const store = setup();

    const editedRole = await firstValueFrom(
      store.updateRole('e-1', 'rol-1', { name: 'Supervisor', permissions: ['catalogo.leer'] }),
    );
    expect(service.updateRole).toHaveBeenCalledWith('e-1', 'rol-1', {
      name: 'Supervisor',
      permissions: ['catalogo.leer'],
    });
    expect(editedRole?.id).toBe('rol-1');

    expect(await firstValueFrom(store.deleteRole('e-1', 'rol-1'))).toBe(true);
    expect(service.listRoles).toHaveBeenCalled();

    const editedPosition = await firstValueFrom(
      store.updatePosition('e-1', 'puesto-1', { name: 'Caja 2' }),
    );
    expect(editedPosition?.id).toBe('puesto-1');
    expect(await firstValueFrom(store.deletePosition('e-1', 'puesto-1'))).toBe(true);

    const updatedAssignment = await firstValueFrom(
      store.updateAssignment('e-1', 'asignacion-1', { roleId: 'rol-1' }),
    );
    expect(updatedAssignment?.id).toBe('asignacion-1');
    expect(await firstValueFrom(store.deleteAssignment('e-1', 'asignacion-1'))).toBe(true);

    const updatedInvitation = await firstValueFrom(
      store.updateInvitation('e-1', 'inv-1', { name: 'Actualizado' }),
    );
    expect(updatedInvitation?.id).toBe('inv-1');
    expect(await firstValueFrom(store.deleteInvitation('e-1', 'inv-1'))).toBe(true);
  });

  it('debe crear un puesto y una invitación', async () => {
    const store = setup();

    const positionCreated = await firstValueFrom(
      store.createPosition('e-1', { code: 'caja_1', name: 'Caja 1' }),
    );
    expect(positionCreated?.id).toBe('puesto-1');

    const invitationCreated = await firstValueFrom(
      store.createInvitation('e-1', {
        email: 'nuevo@test',
        type: 'invitacion',
        roleId: 'rol-1',
      }),
    );
    expect(invitationCreated?.id).toBe('inv-1');
    expect(store.lastInvitation()?.id).toBe('inv-1');
    expect(service.listInvitations).toHaveBeenCalledWith('e-1');
    expect(service.listAssignments).toHaveBeenCalledWith('e-1');
  });

  it('debe usar el catálogo estático cuando falla la carga de permisos', async () => {
    service.listPermissions.mockReturnValueOnce(throwError(() => new Error('permisos')));
    const store = setup();

    await firstValueFrom(store.load('e-1'));

    expect(store.permissions().length).toBeGreaterThan(0);
    expect(store.error()).toBeNull();
  });

  it('debe revocar una invitación y recargar la lista', async () => {
    const store = setup();

    const revoked = await firstValueFrom(store.revokeInvitation('e-1', 'inv-1'));

    expect(revoked).toBe(true);
    expect(service.revokeInvitation).toHaveBeenCalledWith('e-1', 'inv-1');
    expect(service.listInvitations).toHaveBeenCalledWith('e-1');
  });

  it('debe registrar errores de carga y mutaciones', async () => {
    const store = setup();

    service.listRoles.mockReturnValueOnce(throwError(() => new Error('carga')));
    await firstValueFrom(store.load('e-1'));
    expect(store.error()).toBe('carga');

    service.createRole.mockReturnValueOnce(throwError(() => new Error('rol')));
    await firstValueFrom(
      store.createRole('e-1', {
        code: 'cajero',
        name: 'Cajero',
        permissions: ['catalogo.leer'],
      }),
    );
    expect(store.saveError()).toBe('rol');

    service.updateRole.mockReturnValueOnce(throwError(() => new Error('estado')));
    await firstValueFrom(store.toggleRole('e-1', 'rol-1', false));
    expect(store.saveError()).toBe('estado');

    service.deleteRole.mockReturnValueOnce(throwError(() => new Error('eliminar rol')));
    await firstValueFrom(store.deleteRole('e-1', 'rol-1'));
    expect(store.saveError()).toBe('eliminar rol');

    service.createPosition.mockReturnValueOnce(throwError(() => new Error('puesto')));
    await firstValueFrom(store.createPosition('e-1', { code: 'caja_1', name: 'Caja 1' }));
    expect(store.saveError()).toBe('puesto');

    service.updatePosition.mockReturnValueOnce(throwError(() => new Error('editar puesto')));
    await firstValueFrom(store.updatePosition('e-1', 'puesto-1', { name: 'Caja 2' }));
    expect(store.saveError()).toBe('editar puesto');

    service.deletePosition.mockReturnValueOnce(throwError(() => new Error('eliminar puesto')));
    await firstValueFrom(store.deletePosition('e-1', 'puesto-1'));
    expect(store.saveError()).toBe('eliminar puesto');

    service.updateAssignment.mockReturnValueOnce(throwError(() => new Error('editar asignación')));
    await firstValueFrom(store.updateAssignment('e-1', 'asignacion-1', { roleId: 'rol-1' }));
    expect(store.saveError()).toBe('editar asignación');

    service.deleteAssignment.mockReturnValueOnce(
      throwError(() => new Error('finalizar asignación')),
    );
    await firstValueFrom(store.deleteAssignment('e-1', 'asignacion-1'));
    expect(store.saveError()).toBe('finalizar asignación');

    service.createAssignment.mockReturnValueOnce(throwError(() => new Error('crear asignación')));
    await firstValueFrom(
      store.createAssignment('e-1', { userId: 'u-1', roleId: 'rol-1', storeId: 't-1' }),
    );
    expect(store.saveError()).toBe('crear asignación');

    service.transferAssignment.mockReturnValueOnce(throwError(() => new Error('transferir')));
    await firstValueFrom(
      store.transferAssignment('e-1', 'u-1', {
        originBusinessId: 'n-1',
        destinationBusinessId: 'n-2',
        roleId: 'rol-1',
      }),
    );
    expect(store.saveError()).toBe('transferir');

    service.updateAssignment.mockReturnValueOnce(throwError(() => new Error('estado asignación')));
    await firstValueFrom(store.setAssignmentStatus('e-1', 'asignacion-1', 'suspendida'));
    expect(store.saveError()).toBe('estado asignación');

    service.createInvitation.mockReturnValueOnce(throwError(() => new Error('invitacion')));
    await firstValueFrom(
      store.createInvitation('e-1', {
        email: 'nuevo@test',
        type: 'invitacion',
        roleId: 'rol-1',
      }),
    );
    expect(store.saveError()).toBe('invitacion');

    service.updateInvitation.mockReturnValueOnce(
      throwError(() => new Error('actualizar invitación')),
    );
    await firstValueFrom(store.updateInvitation('e-1', 'inv-1', { name: 'Otro' }));
    expect(store.saveError()).toBe('actualizar invitación');

    service.deleteInvitation.mockReturnValueOnce(
      throwError(() => new Error('eliminar invitación')),
    );
    await firstValueFrom(store.deleteInvitation('e-1', 'inv-1'));
    expect(store.saveError()).toBe('eliminar invitación');

    service.revokeInvitation.mockReturnValueOnce(throwError(() => new Error('revocar')));
    await firstValueFrom(store.revokeInvitation('e-1', 'inv-1'));
    expect(store.saveError()).toBe('revocar');

    service.resendInvitation.mockReturnValueOnce(throwError(() => new Error('reenviar')));
    await firstValueFrom(store.resendInvitation('e-1', 'inv-1'));
    expect(store.saveError()).toBe('reenviar');

    service.deleteRole.mockReturnValueOnce(throwError(() => new Error('')));
    await firstValueFrom(store.deleteRole('e-1', 'rol-1'));
    expect(store.saveError()).toBe('No se pudo eliminar el rol.');

    service.updateAssignment.mockReturnValueOnce(throwError(() => new Error('')));
    await firstValueFrom(store.updateAssignment('e-1', 'asignacion-1', { roleId: 'rol-1' }));
    expect(store.saveError()).toBe('No se pudo actualizar la asignación.');
  });

  it('debe permitir gestionar solo al empresario o a un rol con personal.gestionar', () => {
    let store = setup();
    expect(store.canManage()).toBe(true);

    authUser.set({
      id: 'u-2',
      name: 'Staff',
      email: 'staff@test',
      role: 'operativo',
      tenantId: 'e-1',
      negocioId: 'n-1',
      rolEmpresaId: 'r-1',
      permissions: ['personal.gestionar'],
    } as never);
    TestBed.resetTestingModule();
    store = setup();
    expect(store.canManage()).toBe(true);

    authUser.set({
      id: 'u-3',
      name: 'Solo lectura',
      email: 'read@test',
      role: 'operativo',
      tenantId: 'e-1',
      negocioId: 'n-1',
      rolEmpresaId: 'r-2',
      permissions: ['personal.leer'],
    } as never);
    TestBed.resetTestingModule();
    store = setup();
    expect(store.canManage()).toBe(false);
  });

  it('debe exponer usuario actual, asignaciones activas e historial y limpiar señales', async () => {
    const finalized: CompanyAssignment = {
      ...assignment,
      id: 'asignacion-finalizada',
      status: 'finalizada',
    };
    service.listAssignments.mockReturnValueOnce(of([assignment, finalized]));
    const store = setup();

    await firstValueFrom(store.load('e-1'));

    expect(store.currentUserId()).toBe('u-1');
    expect(store.activeAssignments()).toEqual([assignment]);
    expect(store.historyAssignments()).toEqual([finalized]);
    store.clearSaveError();
    store.clearLastInvitation();
    expect(store.saveError()).toBeNull();
    expect(store.lastInvitation()).toBeNull();

    service.updateRole.mockReturnValueOnce(throwError(() => new Error('')));
    await firstValueFrom(store.updateRole('e-1', 'rol-1', { name: 'Otro' }));
    expect(store.saveError()).toBe('No se pudo actualizar el rol.');
  });

  it('debe cargar, crear y revocar el enlace para crear tienda', async () => {
    const store = setup();

    const loaded = await firstValueFrom(store.loadStoreInvitation('e-1', 'n-1'));
    expect(loaded).toEqual(storeInvitation);
    expect(service.getStoreInvitation).toHaveBeenCalledWith('e-1', 'n-1');
    expect(store.storeInvitation()).toEqual(storeInvitation);

    const created = await firstValueFrom(store.createStoreInvitation('e-1', 'n-1'));
    expect(created).toEqual(storeInvitation);
    expect(service.createStoreInvitation).toHaveBeenCalledWith('e-1', 'n-1');
    expect(notifications.showSuccess).toHaveBeenCalled();

    const revoked = await firstValueFrom(store.revokeStoreInvitation('e-1'));
    expect(revoked).toBe(true);
    expect(service.revokeStoreInvitation).toHaveBeenCalledWith('e-1', 'enlace-1');
    expect(store.storeInvitation()).toBeNull();
  });

  it('debe registrar errores del enlace para crear tienda', async () => {
    const store = setup();

    service.getStoreInvitation.mockReturnValueOnce(throwError(() => new Error('sin permiso')));
    expect(await firstValueFrom(store.loadStoreInvitation('e-1', 'n-1'))).toBeNull();
    expect(store.storeInvitation()).toBeNull();

    service.createStoreInvitation.mockReturnValueOnce(throwError(() => new Error('no generó')));
    expect(await firstValueFrom(store.createStoreInvitation('e-1', 'n-1'))).toBeNull();
    expect(store.saveError()).toBe('no generó');

    service.createStoreInvitation.mockReturnValueOnce(of(storeInvitation));
    await firstValueFrom(store.createStoreInvitation('e-1', 'n-1'));
    service.revokeStoreInvitation.mockReturnValueOnce(throwError(() => new Error('no revocó')));
    expect(await firstValueFrom(store.revokeStoreInvitation('e-1'))).toBe(false);
    expect(store.saveError()).toBe('no revocó');
  });

  it('debe cubrir revocación sin enlace y mensajes por defecto del enlace de tienda', async () => {
    const store = setup();

    expect(await firstValueFrom(store.revokeStoreInvitation('e-1'))).toBe(false);

    service.createStoreInvitation.mockReturnValueOnce(throwError(() => new Error('')));
    expect(await firstValueFrom(store.createStoreInvitation('e-1'))).toBeNull();
    expect(store.saveError()).toBe('No se pudo generar el enlace para crear tienda.');

    service.createStoreInvitation.mockReturnValueOnce(of(storeInvitation));
    await firstValueFrom(store.createStoreInvitation('e-1'));
    service.revokeStoreInvitation.mockReturnValueOnce(throwError(() => new Error('')));
    expect(await firstValueFrom(store.revokeStoreInvitation('e-1'))).toBe(false);
    expect(store.saveError()).toBe('No se pudo revocar el enlace para crear tienda.');
  });

  it('debe limpiar el estado', () => {
    const store = setup();
    store.reset();
    expect(store.permissions()).toEqual([]);
    expect(store.roles()).toEqual([]);
    expect(store.positions()).toEqual([]);
    expect(store.assignments()).toEqual([]);
    expect(store.invitations()).toEqual([]);
    expect(store.lastInvitation()).toBeNull();
    expect(store.storeInvitation()).toBeNull();
    expect(store.saveError()).toBeNull();
  });
});
