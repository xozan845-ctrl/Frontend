import {
  canEnterWorkspace,
  canManageLogistics,
  canManageStoreRoles,
  hasPermission,
  isPlatformRole,
  isSuperAdminRole,
  workspaceLanding,
} from './authorization.model';
import type { User } from './auth.model';

const user = (overrides: Partial<User>): User => ({
  id: 'u-1',
  email: 'user@test.local',
  name: 'User',
  ...overrides,
});

describe('authorization policy', () => {
  it('separa plataforma de operación comercial', () => {
    const root = user({ role: 'super_admin' });
    const owner = user({ role: 'empresario', tenantId: 'company-1' });
    const seller = user({ role: 'vendedor', tenantId: 'company-1', storeId: 'store-1' });

    expect(isPlatformRole(root.role)).toBe(true);
    expect(isSuperAdminRole(root.role)).toBe(true);
    expect(canEnterWorkspace(root, 'platform')).toBe(true);
    expect(canEnterWorkspace(root, 'logistics')).toBe(false);
    expect(canEnterWorkspace(owner, 'company')).toBe(true);
    expect(canEnterWorkspace(owner, 'store')).toBe(false);
    expect(canEnterWorkspace(seller, 'store')).toBe(true);
  });

  it('permite al empresario administrar los negocios de su empresa', () => {
    const owner = user({ role: 'empresario', tenantId: 'company-1' });
    const seller = user({ role: 'vendedor', tenantId: 'company-1', storeId: 'store-1' });

    expect(hasPermission(owner, 'company:manage-businesses')).toBe(true);
    expect(hasPermission(seller, 'company:manage-businesses')).toBe(false);
    expect(hasPermission(owner, 'company:manage-personal')).toBe(true);
    expect(hasPermission(seller, 'company:manage-personal')).toBe(false);
  });

  it('permite al personal aceptado entrar al negocio con sus acciones delegadas', () => {
    const staff = user({
      role: 'operativo',
      tenantId: 'company-1',
      negocioId: 'business-1',
      rolEmpresaId: 'role-1',
      permissions: ['catalogo.leer', 'ordenes.leer', 'personal.gestionar'],
    });

    expect(canEnterWorkspace(staff, 'company')).toBe(true);
    expect(workspaceLanding(staff)).toBe('/app/empresa/inicio');
    expect(hasPermission(staff, 'company:read')).toBe(true);
    expect(hasPermission(staff, 'company:sales:read')).toBe(true);
    expect(hasPermission(staff, 'company:catalog:manage')).toBe(true);
    expect(hasPermission(staff, 'company:manage-personal')).toBe(true);
    expect(hasPermission(staff, 'company:settings:manage')).toBe(false);
    expect(hasPermission(staff, 'company:manage-businesses')).toBe(false);
    expect(canEnterWorkspace(staff, 'store')).toBe(false);
  });

  it('mantiene al cajero asignado a una tienda fuera del workspace de empresa', () => {
    const cashier = user({
      role: 'operativo',
      tenantId: 'company-1',
      negocioId: 'business-1',
      rolEmpresaId: 'role-1',
      storeId: 'store-1',
      permissions: ['ordenes.leer', 'ordenes.crear'],
    });

    expect(canEnterWorkspace(cashier, 'store')).toBe(true);
    expect(canEnterWorkspace(cashier, 'company')).toBe(false);
    expect(workspaceLanding(cashier)).toBe('/app/tienda/inicio');
    expect(hasPermission(cashier, 'store:manage-orders')).toBe(true);
    expect(hasPermission(cashier, 'company:sales:read')).toBe(false);
  });

  it('debe permitir al cajero invitado entrar a tienda cuando tiene permisos de ofertas', () => {
    const cashier = user({
      role: 'operativo',
      tenantId: 'company-1',
      negocioId: 'business-1',
      rolEmpresaId: 'role-1',
      storeId: 'store-1',
      permissions: [
        'catalogo.leer',
        'ordenes.leer',
        'tiendas.leer',
        'tiendas.ofertas.leer',
        'tiendas.ofertas.gestionar',
      ],
    });

    expect(canEnterWorkspace(cashier, 'store')).toBe(true);
    expect(hasPermission(cashier, 'store:manage-products')).toBe(true);
    expect(hasPermission(cashier, 'store:read')).toBe(true);
    expect(hasPermission(cashier, 'company:catalog:manage')).toBe(false);
    expect(hasPermission(cashier, 'company:manage-personal')).toBe(false);
  });

  it('mantiene la logística dentro de empresa o tienda, nunca de plataforma', () => {
    const root = user({ role: 'super_admin' });
    const owner = user({ role: 'empresario', tenantId: 'company-1' });
    const seller = user({ role: 'vendedor', tenantId: 'company-1', storeId: 'store-1' });

    expect(hasPermission(root, 'platform:manage-infrastructure')).toBe(true);
    expect(hasPermission(root, 'logistics:manage-fleet')).toBe(false);
    expect(canManageLogistics(owner, 'company')).toBe(true);
    expect(canManageLogistics(owner, 'store')).toBe(false);
    expect(canManageLogistics(seller, 'store')).toBe(true);
    expect(canManageLogistics(seller, 'company')).toBe(false);
  });

  it('separa una empresa logística independiente del tenant comercial', () => {
    const owner = user({
      role: 'vendedor',
      tenantId: 'company-1',
      storeId: 'store-1',
      logisticsCompanyId: 'logistics-1',
      logisticsCompanyRole: 'owner',
    });

    expect(canEnterWorkspace(owner, 'logistics')).toBe(true);
    expect(hasPermission(owner, 'logistics:manage-team')).toBe(true);
    expect(canManageLogistics(owner, 'logistics_company')).toBe(true);
  });

  it('permite entrar a un miembro con rol de empresa logística', () => {
    const member = user({
      role: 'empresa_logistica',
      logisticsCompanyId: 'logistics-1',
      logisticsCompanyRole: 'member',
    });

    expect(canEnterWorkspace(member, 'logistics')).toBe(true);
    expect(hasPermission(member, 'logistics:read')).toBe(true);
    expect(canManageLogistics(member, 'logistics_company')).toBe(false);
  });

  it('permite delegar solo los permisos explícitos de una tienda', () => {
    const seller = user({
      role: 'vendedor',
      tenantId: 'company-1',
      storeId: 'store-1',
      permissions: ['store:read', 'store:manage-roles'],
    });

    expect(canManageStoreRoles(seller)).toBe(true);
    expect(hasPermission(seller, 'store:manage-orders')).toBe(false);
    expect(hasPermission(seller, 'company:manage-sellers')).toBe(false);
  });
});
