import type { User, LoginCredentials } from '../../models/auth.model';
import type { Permission } from '../../models/authorization.model';

const MOCK_ROLE_PERMISSIONS: Readonly<Record<string, readonly Permission[]>> = {
  super_admin: [
    'platform:read',
    'platform:manage-infrastructure',
    'platform:manage-tenants',
    'platform:manage-users',
    'platform:manage-billing',
    'platform:read-audit',
  ],
  admin: ['platform:read', 'platform:manage-users', 'platform:read-audit'],
  empresario: [
    'company:read',
    'company:manage-stores',
    'company:manage-sellers',
    'company:manage-products',
    'company:manage-roles',
    'company:manage-billing',
    'company:sales:read',
    'company:clients:read',
    'company:catalog:manage',
    'company:purchases:manage',
    'company:expenses:manage',
    'company:cash:manage',
    'company:banks:manage',
    'company:payables:manage',
    'company:payroll:manage',
    'company:quotes:manage',
    'company:barcodes:manage',
    'company:credit:manage',
    'company:taxes:manage',
    'company:reports:read',
    'company:analytics:read',
    'company:notifications:read',
    'company:settings:manage',
    'store:read',
    'store:manage',
    'store:manage-products',
    'store:manage-orders',
    'store:manage-clients',
    'store:manage-billing',
    'store:manage-roles',
    'store:manage-logistics',
    'store:barcodes:manage',
    'store:credit:manage',
    'store:banks:manage',
    'store:payables:manage',
    'store:reports:read',
    'logistics:read',
    'logistics:manage-fleet',
    'logistics:manage-routes',
    'logistics:manage-settings',
  ],
  vendedor: [
    'store:read',
    'store:manage',
    'store:manage-products',
    'store:manage-orders',
    'store:manage-clients',
    'store:manage-billing',
    'store:manage-roles',
    'store:manage-logistics',
    'store:barcodes:manage',
    'store:credit:manage',
    'store:banks:manage',
    'store:payables:manage',
    'store:reports:read',
    'logistics:read',
    'logistics:manage-fleet',
    'logistics:manage-routes',
    'logistics:manage-settings',
  ],
  logistica: ['logistics:read', 'logistics:manage-routes'],
  coordinador: ['logistics:read', 'logistics:manage-routes'],
  supervisor: ['logistics:read', 'logistics:manage-routes'],
  operativo: ['logistics:read'],
  empresa_logistica: [
    'logistics:read',
    'logistics:manage-fleet',
    'logistics:manage-routes',
    'logistics:manage-settings',
    'logistics:manage-team',
    'logistics:manage-billing',
  ],
};

/** Datos exclusivos de pruebas y modo mock; la política real no infiere permisos. */
export function mockUserWithPermissions(user: User): User {
  return {
    ...user,
    permissions: user.permissions ?? [
      ...(MOCK_ROLE_PERMISSIONS[user.role ?? ''] ?? []),
      ...(user.logisticsCompanyRole === 'owner'
        ? ['logistics:read', 'logistics:manage-team', 'logistics:manage-billing']
        : []),
    ],
  };
}

/** Sesión sintética exclusiva del modo mock; AuthService valida sus credenciales. */
export function createMockLoginUser(credentials: LoginCredentials): User {
  const name = credentials.email.split('@')[0];
  const role = credentials.email.startsWith('admin')
    ? 'admin'
    : credentials.email.startsWith('empresario')
      ? 'empresario'
      : credentials.email.startsWith('logistica-empresa')
        ? 'empresa_logistica'
        : credentials.email.startsWith('vendedor')
          ? 'vendedor'
          : 'comprador';
  const mockUser: User = {
    id: Math.floor(Math.random() * 1000),
    email: credentials.email,
    name: name.charAt(0).toUpperCase() + name.slice(1),
    // Convención E2E (`R-E-12`): un correo que empieza con `vendedor` entra
    // con rol vendedor y uno con `empresario` con rol empresario (ADR-26,
    // ADR-27) para probar el panel sin backend.
    role,
    ...(role === 'vendedor'
      ? {
          tenantId: 'empresa-demo',
          storeId: 'tienda-demo',
          logisticsOwnership: 'store' as const,
        }
      : {}),
    ...(role === 'empresario' && credentials.email.startsWith('empresario-logistica')
      ? {
          tenantId: 'empresa-demo',
          logisticsCompanyId: 'logistics-demo',
          logisticsCompanyRole: 'owner' as const,
          logisticsOwnership: 'logistics_company' as const,
        }
      : {}),
    ...(role === 'empresa_logistica'
      ? {
          logisticsCompanyId: 'logistics-demo',
          logisticsCompanyRole: 'owner' as const,
          logisticsOwnership: 'logistics_company' as const,
        }
      : {}),
    ...(role === 'vendedor' && credentials.email.startsWith('vendedor-logistica')
      ? {
          tenantId: 'empresa-demo',
          storeId: 'tienda-demo',
          logisticsCompanyId: 'logistics-demo',
          logisticsCompanyRole: 'owner' as const,
          logisticsOwnership: 'logistics_company' as const,
        }
      : {}),
  };
  return mockUserWithPermissions(mockUser);
}
