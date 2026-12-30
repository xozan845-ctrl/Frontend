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
};

const storeInvitation: StoreInvitation = {
  id: 'enlace-1',
  businessId: 'negocio-1',
  status: 'activa',
  expiresAt: '2027-01-06T10:00:00.000Z',
  createdAt: '2026-12-30T10:00:00.000Z',
  url: 'https://app.test/crear-tienda/token-1',
  uses: 0,
};

describe('CompanyPersonalComponent', () => {
  const roles = signal<CompanyRole[]>([role]);
  const positions = signal<CompanyPosition[]>([position]);
  const assignments = signal<CompanyAssignment[]>([assignment]);
  const invitations = signal<CompanyInvitation[]>([invitation]);
  const lastInvitation = signal<CompanyInvitation | null>(null);
  const storeInvitationSignal = signal<StoreInvitation | null>(null);
  const loading = signal(false);
  const saving = signal(false);
  const error = signal<string | null>(null);
  const saveError = signal<string | null>(null);
  const canManage = signal(true);
  const currentUserId = signal('owner-1');
  const activeAssignments = signal<CompanyAssignment[]>([assignment]);
  const historyAssignments = signal<CompanyAssignment[]>([]);
  const memberOptions = signal([{ userId: 'u-1', name: 'Ana', email: 'ana@test' }]);
  const permissions = signal<
    { code: string; module: string; label: string; description: string }[]
  >([]);
  const store = {
    permissions: permissions.asReadonly(),
    roles: roles.asReadonly(),
    positions: positions.asReadonly(),
    assignments: assignments.asReadonly(),
    activeAssignments: activeAssignments.asReadonly(),
    historyAssignments: historyAssignments.asReadonly(),
    memberOptions: memberOptions.asReadonly(),
    currentUserId: currentUserId.asReadonly(),
    invitations: invitations.asReadonly(),
    lastInvitation: lastInvitation.asReadonly(),
    storeInvitation: storeInvitationSignal.asReadonly(),
    loading: loading.asReadonly(),
    saving: saving.asReadonly(),
    error: error.asReadonly(),
    saveError: saveError.asReadonly(),
    canManage: canManage.asReadonly(),
    load: vi.fn(() => of(undefined)),
    createRole: vi.fn(() => of(role)),
    updateRole: vi.fn(() => of(role)),
    toggleRole: vi.fn(() => of(role)),
    deleteRole: vi.fn(() => of(true)),
    createPosition: vi.fn(() => of(position)),
    updatePosition: vi.fn(() => of(position)),
    deletePosition: vi.fn(() => of(true)),
    createAssignment: vi.fn(() => of(assignment)),
    updateAssignment: vi.fn(() => of(assignment)),
    transferAssignment: vi.fn(() => of(true)),
    setAssignmentStatus: vi.fn(() => of(assignment)),
    deleteAssignment: vi.fn(() => of(true)),
    createInvitation: vi.fn(() => of(invitation)),
    updateInvitation: vi.fn(() => of(invitation)),
    resendInvitation: vi.fn(() => of({ ...invitation, url: 'https://app.test/incorporacion/new' })),
    deleteInvitation: vi.fn(() => of(true)),
    revokeInvitation: vi.fn(() => of(true)),
    loadStoreInvitation: vi.fn(() => of(null)),
    createStoreInvitation: vi.fn(() => of(storeInvitation)),
    revokeStoreInvitation: vi.fn(() => of(true)),
    clearSaveError: vi.fn(),
    clearLastInvitation: vi.fn(),
  };
  const portalStores = signal<{ id: string; name: string; businessId?: string | null }[]>([
    { id: 'tienda-1', name: 'Centro' },
  ]);
  const portal = {
    stores: portalStores.asReadonly(),
    loadStores: vi.fn(),
  };
  const businessContext = {
    activeBusinessId: signal('negocio-1').asReadonly(),
    options: signal([
      { id: 'negocio-1', label: 'Principal' },
      { id: 'negocio-2', label: 'Sucursal' },
    ]).asReadonly(),
  };
  const auth = {
    user: signal({
      id: 'owner-1',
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
    activeAssignments.set([assignment]);
    historyAssignments.set([]);
    memberOptions.set([{ userId: 'u-1', name: 'Ana', email: 'ana@test' }]);
    permissions.set([]);
    currentUserId.set('owner-1');
    invitations.set([invitation]);
    lastInvitation.set(null);
    storeInvitationSignal.set(null);
    portalStores.set([{ id: 'tienda-1', name: 'Centro' }]);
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
      channel: 'email',
    });
  });

  it('debe exigir tienda al invitar con un rol que gestiona ofertas', async () => {
    roles.set([{ ...role, permissions: ['catalogo.leer', 'tiendas.ofertas.gestionar'] }]);
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.setTab('invitaciones');
    fixture.detectChanges();
    component.openInvitation();
    fixture.detectChanges();

    expect(component.invitationForm.controls.storeId.value).toBe('tienda-1');

    component.invitationForm.patchValue({
      email: 'cajero@empresa.test',
      storeId: '',
    });
    component.submitInvitation();
    fixture.detectChanges();

    expect(store.createInvitation).not.toHaveBeenCalled();
    expect(notifications.showError).toHaveBeenCalledWith('Selecciona una tienda para este rol.');
    expect(
      fixture.nativeElement.querySelector('[data-testid="personal-invitation-store-required"]'),
    ).not.toBeNull();
  });

  it('debe crear una invitación para WhatsApp y generar el enlace personalizado', async () => {
    const fixture = await setup();
    const withUrl: CompanyInvitation = {
      ...invitation,
      url: 'https://app.test/incorporacion/token-1',
      companyName: 'Empresa Demo',
      roleName: 'Cajero',
      expiresAt: '2026-12-16T10:00:00.000Z',
    };
    lastInvitation.set(withUrl);
    fixture.componentInstance.setTab('invitaciones');
    fixture.componentInstance.openInvitation();
    fixture.detectChanges();

    fixture.componentInstance.invitationForm.patchValue({
      channel: 'whatsapp',
      whatsappPhone: '+505 8888-0000',
      email: 'nuevo@empresa.test',
      name: 'Nuevo',
      type: 'contratacion',
      roleId: 'rol-1',
    });
    fixture.componentInstance.onChannelChange();
    fixture.detectChanges();
    fixture.componentInstance.submitInvitation();
    fixture.detectChanges();

    expect(store.createInvitation).toHaveBeenCalledWith('e-1', {
      email: 'nuevo@empresa.test',
      name: 'Nuevo',
      type: 'contratacion',
      roleId: 'rol-1',
      storeId: null,
      positionId: null,
      businessId: 'negocio-1',
      channel: 'whatsapp',
      whatsappPhone: '+505 8888-0000',
    });

    const host = fixture.nativeElement as HTMLElement;
    const link = host.querySelector(
      '[data-testid="personal-invitation-share-whatsapp"]',
    ) as HTMLAnchorElement;
    expect(link).not.toBeNull();
    expect(link.getAttribute('href')).toContain('https://wa.me/50588880000?text=');
    expect(decodeURIComponent(link.getAttribute('href')?.split('text=')[1] ?? '')).toContain(
      'https://app.test/incorporacion/token-1',
    );
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(
      host.querySelector('[data-testid="personal-invitation-channel-badge"]')?.textContent,
    ).toContain('WhatsApp');
    const message = decodeURIComponent(link.getAttribute('href')?.split('text=')[1] ?? '');
    expect(message).toContain('Hola, Nuevo.');
    expect(message).toContain('Empresa Demo te invita a formar parte de su equipo como Cajero.');
    expect(message).toContain('- Empresa: Empresa Demo');
    expect(message).toContain('- Rol: Cajero');
    expect(message).toContain('- Vence:');
    expect(message).toContain('Invitación personal de un solo uso.');
    expect(message).not.toMatch(/[\uFFFD\u{1F300}-\u{1FAFF}]/u);
    expect(host.querySelector('[data-testid="personal-invitation-preview"]')).not.toBeNull();
    expect(
      host.querySelector('[data-testid="personal-invitation-company-avatar"]')?.textContent,
    ).toContain('E');
  });

  it('no debe crear invitación por WhatsApp sin número válido', async () => {
    const fixture = await setup();
    fixture.componentInstance.openInvitation();
    fixture.componentInstance.invitationForm.patchValue({
      channel: 'whatsapp',
      whatsappPhone: '123',
      email: 'nuevo@empresa.test',
      roleId: 'rol-1',
    });
    fixture.componentInstance.onChannelChange();
    fixture.componentInstance.submitInvitation();

    expect(store.createInvitation).not.toHaveBeenCalled();
  });

  it('debe generar, compartir y revocar el enlace para crear tienda', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.setTab('invitaciones');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    host
      .querySelector<HTMLButtonElement>('[data-testid="personal-store-invitation-create"]')
      ?.click();
    expect(store.createStoreInvitation).toHaveBeenCalledWith('e-1', 'negocio-1');
    expect(store.loadStoreInvitation).toHaveBeenCalledWith('e-1', 'negocio-1');

    storeInvitationSignal.set(storeInvitation);
    fixture.detectChanges();
    expect(
      host.querySelector<HTMLInputElement>('[data-testid="personal-store-invitation-url"]')?.value,
    ).toBe(storeInvitation.url);
    const share = host.querySelector<HTMLAnchorElement>(
      '[data-testid="personal-store-invitation-share-whatsapp"]',
    );
    expect(share?.getAttribute('href')).toContain('https://wa.me/?text=');
    expect(decodeURIComponent(share?.getAttribute('href')?.split('text=')[1] ?? '')).toContain(
      storeInvitation.url,
    );

    host
      .querySelector<HTMLButtonElement>('[data-testid="personal-store-invitation-revoke"]')
      ?.click();
    expect(store.revokeStoreInvitation).toHaveBeenCalledWith('e-1');
  });

  it('debe filtrar roles, tiendas y puestos por el negocio seleccionado', async () => {
    const northRole: CompanyRole = {
      ...role,
      id: 'rol-norte',
      code: 'vendedor_norte',
      name: 'Vendedor Norte',
      businessId: 'negocio-2',
    };
    const southPosition: CompanyPosition = {
      ...position,
      businessId: 'negocio-1',
    };
    const northPosition: CompanyPosition = {
      ...position,
      id: 'puesto-norte',
      code: 'caja_norte',
      name: 'Caja Norte',
      businessId: 'negocio-2',
    };
    roles.set([role, northRole]);
    positions.set([southPosition, northPosition]);
    portalStores.set([
      { id: 'tienda-1', name: 'Centro', businessId: 'negocio-1' },
      { id: 'tienda-norte', name: 'Tienda Norte', businessId: 'negocio-2' },
    ]);
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.setTab('invitaciones');
    component.openInvitation();
    component.invitationForm.controls.businessId.setValue('negocio-2');
    fixture.detectChanges();

    const roleOptions = [
      ...(fixture.nativeElement.querySelectorAll(
        '#invitation-role option',
      ) as NodeListOf<HTMLOptionElement>),
    ].map((option) => option.textContent?.trim() ?? '');
    expect(roleOptions.some((text) => text.includes('Vendedor Norte'))).toBe(true);
    expect(roleOptions.some((text) => text.includes('Cajero'))).toBe(true);

    const storeOptions = [
      ...(fixture.nativeElement.querySelectorAll(
        '#invitation-store option',
      ) as NodeListOf<HTMLOptionElement>),
    ].map((option) => option.textContent?.trim() ?? '');
    expect(storeOptions.some((text) => text.includes('Tienda Norte'))).toBe(true);
    expect(storeOptions.some((text) => text.includes('Centro'))).toBe(false);

    const positionOptions = [
      ...(fixture.nativeElement.querySelectorAll(
        '#invitation-position option',
      ) as NodeListOf<HTMLOptionElement>),
    ].map((option) => option.textContent?.trim() ?? '');
    expect(positionOptions.some((text) => text.includes('Caja Norte'))).toBe(true);
    expect(positionOptions.some((text) => text.includes('Caja 1'))).toBe(false);
  });

  it('debe preseleccionar rol y tienda solo del negocio activo al abrir una invitación', async () => {
    const northRole: CompanyRole = {
      ...role,
      id: 'rol-norte',
      code: 'vendedor_norte',
      name: 'Vendedor Norte',
      businessId: 'negocio-2',
      permissions: ['tiendas.ofertas.gestionar'],
    };
    const localRole: CompanyRole = {
      ...role,
      id: 'rol-local',
      code: 'vendedor_local',
      name: 'Vendedor Local',
      businessId: 'negocio-1',
      permissions: ['tiendas.ofertas.gestionar'],
    };
    roles.set([northRole, localRole]);
    portalStores.set([
      { id: 'tienda-norte', name: 'Tienda Norte', businessId: 'negocio-2' },
      { id: 'tienda-1', name: 'Centro', businessId: 'negocio-1' },
    ]);
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.openInvitation();

    expect(component.invitationForm.controls.roleId.value).toBe('rol-local');
    expect(component.invitationForm.controls.storeId.value).toBe('tienda-1');
    expect(component.isRoleProtected({ ...role, code: 'vendedor' })).toBe(true);
  });

  it('debe conservar el teléfono al reenviar una invitación por WhatsApp', async () => {
    const whatsappInvitation: CompanyInvitation = {
      ...invitation,
      channel: 'whatsapp',
      whatsappPhone: '50588881234',
      url: 'https://app.test/incorporacion/token-1',
    };
    lastInvitation.set(whatsappInvitation);
    const fixture = await setup();
    const component = fixture.componentInstance;
    store.resendInvitation.mockReturnValueOnce(
      of({
        ...whatsappInvitation,
        url: 'https://app.test/incorporacion/new',
        whatsappPhone: '50588881234',
      }),
    );
    component.resendInvitation(invitation);
    fixture.detectChanges();

    expect(component.lastInvitationPhone()).toBe('50588881234');
    expect(component.whatsappShareUrl()).toContain('https://wa.me/50588881234?text=');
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

  it('debe proteger la propia asignación del usuario', async () => {
    const own = { ...assignment, id: 'asignacion-own', userId: 'owner-1' };
    assignments.set([own]);
    activeAssignments.set([own]);
    const fixture = await setup();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(
      host.querySelector('[data-testid="personal-assignment-protected-asignacion-own"]'),
    ).not.toBeNull();
    expect(
      host.querySelector('[data-testid="personal-assignment-remove-asignacion-own"]'),
    ).toBeNull();
  });

  it('debe editar y eliminar roles y puestos con confirmación', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;

    component.setTab('roles');
    component.editRole(role);
    fixture.detectChanges();
    component.roleForm.patchValue({ name: 'Cajero Senior' });
    component.permissionRows[0].control.setValue(true);
    component.submitRole();
    expect(store.updateRole).toHaveBeenCalledWith('e-1', 'rol-1', {
      code: 'cajero',
      name: 'Cajero Senior',
      description: '',
      permissions: ['catalogo.leer'],
    });
    component.confirmDeleteRole(role);
    expect(store.deleteRole).toHaveBeenCalledWith('e-1', 'rol-1');

    component.setTab('puestos');
    component.editPosition(position);
    fixture.detectChanges();
    component.positionForm.patchValue({ name: 'Caja Principal' });
    component.submitPosition();
    expect(store.updatePosition).toHaveBeenCalledWith('e-1', 'puesto-1', {
      code: 'caja_1',
      name: 'Caja Principal',
      type: 'operativo',
      storeId: null,
    });
    component.confirmDeletePosition(position);
    expect(store.deletePosition).toHaveBeenCalledWith('e-1', 'puesto-1');
  });

  it('debe proteger el rol empresario y editar o eliminar invitaciones', async () => {
    const protectedRole: CompanyRole = {
      ...role,
      id: 'rol-owner',
      code: 'empresario',
      name: 'Empresario',
      permissions: [],
    };
    roles.set([protectedRole]);
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.setTab('roles');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-testid="personal-role-protected-rol-owner"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="personal-role-edit-rol-owner"]')).toBeNull();

    component.setTab('invitaciones');
    component.editInvitation(invitation);
    fixture.detectChanges();
    component.invitationForm.patchValue({
      name: 'Actualizado',
      roleId: 'rol-1',
    });
    component.submitInvitation();
    expect(store.updateInvitation).toHaveBeenCalledWith('e-1', 'inv-1', {
      name: 'Actualizado',
      type: 'invitacion',
      roleId: 'rol-1',
      storeId: null,
      positionId: null,
    });

    invitations.set([{ ...invitation, id: 'inv-revocada', status: 'revocada' }]);
    fixture.detectChanges();
    component.confirmDeleteInvitation({ ...invitation, id: 'inv-revocada', status: 'revocada' });
    expect(store.deleteInvitation).toHaveBeenCalledWith('e-1', 'inv-revocada');
  });

  it('debe autogenerar códigos de rol y puesto desde el nombre sin pisar ediciones manuales', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;

    component.setTab('roles');
    component.openRole();
    fixture.detectChanges();
    component.roleForm.controls.name.setValue('Cajero Ñandú');
    fixture.detectChanges();
    expect(component.roleForm.controls.code.value).toBe('cajero_nandu');
    expect(
      (
        fixture.nativeElement.querySelector(
          '[data-testid="personal-role-code"]',
        ) as HTMLInputElement
      ).value,
    ).toBe('cajero_nandu');

    component.roleForm.controls.code.setValue('mi_rol');
    component.roleForm.controls.name.setValue('Otro nombre');
    expect(component.roleForm.controls.code.value).toBe('mi_rol');

    component.editRole(role);
    fixture.detectChanges();
    component.roleForm.controls.name.setValue('Cajero editado');
    expect(component.roleForm.controls.code.value).toBe('cajero');

    component.setTab('puestos');
    component.openPosition();
    fixture.detectChanges();
    component.positionForm.controls.name.setValue('Caja Principal 2');
    fixture.detectChanges();
    expect(component.positionForm.controls.code.value).toBe('caja_principal_2');
    expect(
      (
        fixture.nativeElement.querySelector(
          '[data-testid="personal-position-code"]',
        ) as HTMLInputElement
      ).value,
    ).toBe('caja_principal_2');

    component.positionForm.controls.code.setValue('caja_manual');
    component.positionForm.controls.name.setValue('Otra caja');
    expect(component.positionForm.controls.code.value).toBe('caja_manual');

    component.editPosition(position);
    fixture.detectChanges();
    component.positionForm.controls.name.setValue('Caja 2');
    expect(component.positionForm.controls.code.value).toBe('caja_1');
  });

  it('debe crear una asignación para un miembro existente', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.openCreateAssignment();
    fixture.detectChanges();

    component.assignmentForm.patchValue({
      userId: 'u-2',
      roleId: 'rol-1',
      storeId: 'tienda-1',
      positionId: '',
      businessId: 'negocio-2',
    });
    component.submitAssignment();

    expect(store.createAssignment).toHaveBeenCalledWith('e-1', {
      userId: 'u-2',
      roleId: 'rol-1',
      storeId: 'tienda-1',
      positionId: null,
      businessId: 'negocio-2',
    });
  });

  it('no debe crear una asignación sin tienda ni puesto', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.openCreateAssignment();
    fixture.detectChanges();

    component.assignmentForm.patchValue({
      userId: 'u-2',
      roleId: 'rol-1',
      storeId: '',
      positionId: '',
    });
    component.submitAssignment();

    expect(store.createAssignment).not.toHaveBeenCalled();
    expect(notifications.showError).toHaveBeenCalledWith(
      'Elige una tienda o un puesto para la asignación.',
    );
  });

  it('debe suspender y reactivar una asignación', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.toggleAssignmentStatus(assignment);
    expect(store.setAssignmentStatus).toHaveBeenCalledWith('e-1', 'asignacion-1', 'suspendida');

    const suspended = { ...assignment, status: 'suspendida' };
    component.toggleAssignmentStatus(suspended);
    expect(store.setAssignmentStatus).toHaveBeenCalledWith('e-1', 'asignacion-1', 'activa');
  });

  it('debe transferir una asignación a otro negocio', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.openTransfer({ ...assignment, businessId: 'negocio-1' });
    fixture.detectChanges();

    component.transferForm.patchValue({
      businessId: 'negocio-2',
      roleId: 'rol-1',
      storeId: 'tienda-1',
      positionId: '',
    });
    component.submitTransfer();

    expect(store.transferAssignment).toHaveBeenCalledWith('e-1', 'u-1', {
      originBusinessId: 'negocio-1',
      destinationBusinessId: 'negocio-2',
      roleId: 'rol-1',
      storeId: 'tienda-1',
      positionId: null,
    });
  });

  it('debe mostrar el historial y filtrar el equipo', async () => {
    historyAssignments.set([
      {
        ...assignment,
        id: 'asignacion-old',
        status: 'finalizada',
        endAt: '2026-12-01T10:00:00.000Z',
      },
    ]);
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.toggleHistory();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-testid="personal-team-history"]')).not.toBeNull();
    expect(host.querySelectorAll('[data-testid="personal-team-history"] tbody tr')).toHaveLength(1);

    component.onTeamQuery({ target: { value: 'no-existe' } } as unknown as Event);
    fixture.detectChanges();
    expect(host.querySelector('[data-testid="personal-team-no-results"]')).not.toBeNull();
  });

  it('debe reenviar una invitación y filtrar por estado', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.setTab('invitaciones');
    fixture.detectChanges();

    component.resendInvitation(invitation);
    expect(store.resendInvitation).toHaveBeenCalledWith('e-1', 'inv-1');

    component.onInvitationStatusChange({
      target: { value: 'aceptada' },
    } as unknown as Event);
    fixture.detectChanges();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector(
        '[data-testid="personal-invitations-no-results"]',
      ),
    ).not.toBeNull();
    expect(component.invitationStatusFilter()).toBe('aceptada');
  });

  it('debe crear un puesto con metadata y alcance de negocio', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.openPosition();
    fixture.detectChanges();
    component.positionForm.patchValue({
      code: 'caja_2',
      name: 'Caja 2',
      type: 'operativo',
      storeId: 'tienda-1',
      businessId: 'negocio-2',
      metadata: '{"zona":"mostrador"}',
    });
    component.submitPosition();

    expect(store.createPosition).toHaveBeenCalledWith('e-1', {
      code: 'caja_2',
      name: 'Caja 2',
      type: 'operativo',
      storeId: 'tienda-1',
      businessId: 'negocio-2',
      metadata: { zona: 'mostrador' },
    });
  });

  it('debe rechazar metadata que no sea un objeto JSON', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.openPosition();
    fixture.detectChanges();
    component.positionForm.patchValue({
      code: 'caja_2',
      name: 'Caja 2',
      type: 'operativo',
      metadata: '[1,2]',
    });
    component.submitPosition();

    expect(store.createPosition).not.toHaveBeenCalled();
    expect(notifications.showError).toHaveBeenCalledWith(
      'La metadata debe ser un objeto JSON válido.',
    );
  });

  it('debe renderizar y guardar permisos nuevos del catálogo remoto', async () => {
    permissions.set([
      {
        code: 'nuevo.permiso',
        module: 'Nuevo módulo',
        label: 'Nuevo permiso',
        description: 'Acción remota.',
      },
    ]);
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.setTab('roles');
    component.openRole();
    fixture.detectChanges();

    expect(
      component
        .permissionModules()
        .some((group) => group.rows.some((row) => row.code === 'nuevo.permiso')),
    ).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Nuevo módulo');
    const checkbox = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      '[data-testid="personal-permission-nuevo.permiso"]',
    );
    expect(checkbox).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Nuevo módulo');
    checkbox!.click();
    component.roleForm.patchValue({
      code: 'remoto',
      name: 'Rol remoto',
      description: '',
      businessId: '',
    });
    component.submitRole();

    expect(store.createRole).toHaveBeenCalledWith('e-1', {
      code: 'remoto',
      name: 'Rol remoto',
      description: '',
      permissions: ['nuevo.permiso'],
      businessId: null,
    });
  });

  it('debe bloquear códigos de rol reservados', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.openRole();
    fixture.detectChanges();
    component.roleForm.patchValue({
      code: 'vendedor',
      name: 'Vendedor',
      description: '',
      businessId: 'negocio-1',
    });
    component.permissionRows[0].control.setValue(true);
    component.submitRole();

    expect(store.createRole).not.toHaveBeenCalled();
    expect(notifications.showError).toHaveBeenCalledWith(
      'Ese código está reservado para un rol base.',
    );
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
