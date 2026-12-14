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

describe('CompanyPersonalStore', () => {
  const service = {
    listRoles: vi.fn(() => of([role])),
    listPositions: vi.fn(() => of([position])),
    listAssignments: vi.fn(() => of([assignment])),
    listInvitations: vi.fn(() => of([invitation])),
    createRole: vi.fn(() => of(role)),
    updateRole: vi.fn(() => of({ ...role, active: false })),
    createPosition: vi.fn(() => of(position)),
    createInvitation: vi.fn(() => of(invitation)),
    revokeInvitation: vi.fn(() => of(true)),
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

    expect(store.roles()).toHaveLength(1);
    expect(store.positions()).toHaveLength(1);
    expect(store.assignments()).toHaveLength(1);
    expect(store.invitations()).toHaveLength(1);
    expect(store.loading()).toBe(false);
    expect(store.error()).toBeNull();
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

    expect(service.updateRole).toHaveBeenCalledWith('e-1', 'rol-1', false);
    expect(updated?.active).toBe(false);
    expect(store.saving()).toBe(false);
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

    service.createPosition.mockReturnValueOnce(throwError(() => new Error('puesto')));
    await firstValueFrom(store.createPosition('e-1', { code: 'caja_1', name: 'Caja 1' }));
    expect(store.saveError()).toBe('puesto');

    service.createInvitation.mockReturnValueOnce(throwError(() => new Error('invitacion')));
    await firstValueFrom(
      store.createInvitation('e-1', {
        email: 'nuevo@test',
        type: 'invitacion',
        roleId: 'rol-1',
      }),
    );
    expect(store.saveError()).toBe('invitacion');

    service.revokeInvitation.mockReturnValueOnce(throwError(() => new Error('revocar')));
    await firstValueFrom(store.revokeInvitation('e-1', 'inv-1'));
    expect(store.saveError()).toBe('revocar');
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

  it('debe limpiar el estado', () => {
    const store = setup();
    store.reset();
    expect(store.roles()).toEqual([]);
    expect(store.positions()).toEqual([]);
    expect(store.assignments()).toEqual([]);
    expect(store.invitations()).toEqual([]);
    expect(store.lastInvitation()).toBeNull();
    expect(store.saveError()).toBeNull();
  });
});
