import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import CompanyPersonalComponent from './company-personal.component';
import { AuthStore } from '../../../auth/public-api';
import { BusinessContextStore } from '../../state/business-context/business-context.store';
import { CompanyPersonalStore } from '../../state/company-personal/company-personal.store';
import { CompanyPortalStore } from '@domains/company-sales/public-api';
import { NotificationService } from '@core/services/notification/notification.service';
import { SeoService } from '@core/services/seo/seo.service';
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
};

describe('CompanyPersonalComponent', () => {
  const roles = signal<CompanyRole[]>([role]);
  const positions = signal<CompanyPosition[]>([position]);
  const assignments = signal<CompanyAssignment[]>([assignment]);
  const invitations = signal<CompanyInvitation[]>([invitation]);
  const lastInvitation = signal<CompanyInvitation | null>(null);
  const loading = signal(false);
  const saving = signal(false);
  const error = signal<string | null>(null);
  const saveError = signal<string | null>(null);
  const canManage = signal(true);
  const store = {
    roles: roles.asReadonly(),
    positions: positions.asReadonly(),
    assignments: assignments.asReadonly(),
    invitations: invitations.asReadonly(),
    lastInvitation: lastInvitation.asReadonly(),
    loading: loading.asReadonly(),
    saving: saving.asReadonly(),
    error: error.asReadonly(),
    saveError: saveError.asReadonly(),
    canManage: canManage.asReadonly(),
    load: vi.fn(() => of(undefined)),
    createRole: vi.fn(() => of(role)),
    toggleRole: vi.fn(() => of(role)),
    createPosition: vi.fn(() => of(position)),
    createInvitation: vi.fn(() => of(invitation)),
    revokeInvitation: vi.fn(() => of(true)),
    clearSaveError: vi.fn(),
    clearLastInvitation: vi.fn(),
  };
  const portal = {
    stores: signal([{ id: 'tienda-1', name: 'Centro' }]).asReadonly(),
    loadStores: vi.fn(),
  };
  const businessContext = { activeBusinessId: signal('negocio-1').asReadonly() };
  const auth = {
    user: signal({
      id: 'u-1',
      name: 'Eva',
      email: 'eva@test',
      role: 'empresario',
      tenantId: 'e-1',
    }).asReadonly(),
  };
  const notifications = { showSuccess: vi.fn(), showError: vi.fn() };
  const seo = { setPage: vi.fn(), updateTitle: vi.fn(), reset: vi.fn() };
  const route = { snapshot: { queryParamMap: { get: () => null } } };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyPersonalComponent],
      providers: [
        provideRouter([]),
        { provide: CompanyPersonalStore, useValue: store },
        { provide: CompanyPortalStore, useValue: portal },
        { provide: BusinessContextStore, useValue: businessContext },
        { provide: AuthStore, useValue: auth },
        { provide: NotificationService, useValue: notifications },
        { provide: SeoService, useValue: seo },
        { provide: ActivatedRoute, useValue: route },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyPersonalComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    roles.set([role]);
    positions.set([position]);
    assignments.set([assignment]);
    invitations.set([invitation]);
    lastInvitation.set(null);
    loading.set(false);
    saving.set(false);
    error.set(null);
    saveError.set(null);
    canManage.set(true);
    TestBed.resetTestingModule();
  });

  it('debe mostrar las pestañas y el equipo', async () => {
    const fixture = await setup();

    expect(
      fixture.nativeElement.querySelector('[data-testid="personal-tab-equipo"]'),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="personal-tab-roles"]'),
    ).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Ana');
    expect(fixture.nativeElement.textContent).toContain('Cajero');
  });

  it('debe crear un rol con permisos', async () => {
    const fixture = await setup();
    fixture.componentInstance.openRole();
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.roleForm.patchValue({ code: 'supervisor', name: 'Supervisor' });
    component.permissionRows[0].control.setValue(true);
    component.submitRole();

    expect(store.createRole).toHaveBeenCalledWith('e-1', {
      code: 'supervisor',
      name: 'Supervisor',
      description: '',
      permissions: ['catalogo.leer'],
      businessId: 'negocio-1',
    });
  });

  it('debe crear un puesto', async () => {
    const fixture = await setup();
    fixture.componentInstance.openPosition();
    fixture.detectChanges();

    fixture.componentInstance.positionForm.patchValue({
      code: 'caja_2',
      name: 'Caja 2',
      type: 'operativo',
      storeId: 'tienda-1',
    });
    fixture.componentInstance.submitPosition();

    expect(store.createPosition).toHaveBeenCalledWith('e-1', {
      code: 'caja_2',
      name: 'Caja 2',
      type: 'operativo',
      storeId: 'tienda-1',
      businessId: 'negocio-1',
    });
  });

  it('debe crear una invitación', async () => {
    const fixture = await setup();
    fixture.componentInstance.openInvitation();
    fixture.detectChanges();

    fixture.componentInstance.invitationForm.patchValue({
      email: 'nuevo@empresa.test',
      name: 'Nuevo',
      type: 'contratacion',
      roleId: 'rol-1',
      storeId: 'tienda-1',
    });
    fixture.componentInstance.submitInvitation();

    expect(store.createInvitation).toHaveBeenCalledWith('e-1', {
      email: 'nuevo@empresa.test',
      name: 'Nuevo',
      type: 'contratacion',
      roleId: 'rol-1',
      storeId: 'tienda-1',
      positionId: null,
      businessId: 'negocio-1',
    });
  });

  it('debe revocar una invitación con confirmación', async () => {
    const fixture = await setup();

    fixture.componentInstance.setTab('invitaciones');
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[data-testid="personal-invitation-revoke-inv-1"]').click();
    fixture.detectChanges();
    fixture.nativeElement
      .querySelector('[data-testid="personal-invitation-confirm-inv-1"]')
      .click();

    expect(store.revokeInvitation).toHaveBeenCalledWith('e-1', 'inv-1');
  });

  it('no debe mostrar acciones de gestión sin permiso', async () => {
    canManage.set(false);
    const fixture = await setup();
    fixture.componentInstance.setTab('roles');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="personal-role-create"]')).toBeNull();

    fixture.componentInstance.setTab('invitaciones');
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[data-testid="personal-invitation-create"]'),
    ).toBeNull();
  });

  it('debe cambiar de pestaña y reflejarlo en la URL', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.setTab('roles');
    fixture.detectChanges();

    expect(component.tab()).toBe('roles');
    expect(navigate).toHaveBeenCalled();
  });
});
