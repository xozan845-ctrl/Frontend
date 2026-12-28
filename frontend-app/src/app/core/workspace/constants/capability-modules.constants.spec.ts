import type { Route, Routes } from '@angular/router';
import { ADMIN_ROUTES } from '../../../features/applications/admin/admin.routes';
import { COMPANY_WORKSPACE_ROUTE } from '../../../features/applications/company/company.routes';
import { LOGISTICA_ROUTES } from '../../../features/applications/logistica/logistica.routes';
import { STORE_ROUTES } from '../../../features/applications/store/store.routes';
import {
  CAPABILITY_MODULES,
  capabilityModuleById,
  capabilityModuleGroups,
} from './capability-modules.constants';

/** Árbol de rutas del backoffice con los `loadChildren` ya resueltos. */
async function resolveRoutes(routes: Routes): Promise<Route[]> {
  const resolved: Route[] = [];

  for (const route of routes) {
    const children = await resolveRoutes(route.children ?? []);
    const lazyChildren = route.loadChildren
      ? await (route.loadChildren as () => Promise<Routes>)()
      : [];
    resolved.push({
      ...route,
      children: [...children, ...(await resolveRoutes(lazyChildren))],
    });
  }

  return resolved;
}

/** Comprueba si un path absoluto del registro casa con el árbol resuelto. */
function matchesUrl(routes: readonly Route[], segments: readonly string[]): boolean {
  return routes.some((route) => matchesRoute(route, segments));
}

function matchesRoute(route: Route, segments: readonly string[]): boolean {
  if (route.path === '**') return true;
  const parts = (route.path ?? '').split('/').filter(Boolean);

  if (parts.length === 0) {
    if (route.pathMatch === 'full' && segments.length > 0) return false;
    if (route.children && route.children.length > 0) {
      return matchesUrl(route.children, segments);
    }
    return segments.length === 0;
  }

  if (parts.length > segments.length) return false;

  const matched = parts.every((part, index) => {
    if (part === '**') return true;
    if (part.startsWith(':')) return Boolean(segments[index]);
    return part === segments[index];
  });
  if (!matched) return false;

  const rest = segments.slice(parts.length);
  if (route.children && route.children.length > 0) {
    return matchesUrl(route.children, rest);
  }
  return rest.length === 0;
}

async function workspaceRouteTree(): Promise<Route[]> {
  return resolveRoutes([
    COMPANY_WORKSPACE_ROUTE,
    { path: 'tienda', children: STORE_ROUTES },
    { path: 'admin', children: ADMIN_ROUTES },
    { path: 'logistica', children: LOGISTICA_ROUTES },
  ]);
}

describe('capability-modules.constants', () => {
  it('debe agrupar operación, administración y footer de empresa', () => {
    const groups = capabilityModuleGroups('company', () => true);
    const labels = groups.map((group) => group.label);
    const items = groups.flatMap((group) => group.items.map((item) => item.label));

    expect(labels).toContain('Empresa · Operación');
    expect(labels).toContain('Empresa · Administración');
    expect(labels).toContain('Negocio · Operación');
    expect(items).toContain('Ventas');
    expect(items).toContain('Personal');
  });

  it('debe separar los módulos de tienda de los de empresa', () => {
    const companyIds = capabilityModuleGroups('company', () => true).flatMap((group) =>
      group.items.map((item) => item.id),
    );
    const storeIds = capabilityModuleGroups('store', () => true).flatMap((group) =>
      group.items.map((item) => item.id),
    );

    expect(companyIds).toContain('company.sales');
    expect(companyIds).not.toContain('store.sales');
    expect(storeIds).toContain('store.sales');
    expect(storeIds).not.toContain('company.sales');
  });

  it('debe marcar como pronto los módulos financieros y de catálogo cuando su fase sigue pendiente', () => {
    const pendingIds = [
      'company.billing',
      'company.accounting',
      'company.taxes',
      'company.payables',
      'company.barcodes',
      'company.commissions',
      'store.billing',
      'store.payables',
      'store.barcodes',
      'store.commissions',
    ];

    for (const id of pendingIds) {
      expect(capabilityModuleById(id)?.status, id).toBe('soon');
    }
    expect(capabilityModuleById('company.sales')?.status).toBe('ready');
  });

  it('debe respetar el predicado de visibilidad', () => {
    const groups = capabilityModuleGroups('company', (module) => !module.permission);
    const ids = groups.flatMap((group) => group.items.map((item) => item.id));

    expect(ids).toEqual([]);
  });

  it('debe resolver un módulo por id', () => {
    expect(capabilityModuleById('company.sales')?.label).toBe('Ventas');
    expect(capabilityModuleById('no.existe')).toBeUndefined();
  });

  it('debe incluir plataforma y logística', () => {
    const platformIds = capabilityModuleGroups('platform', () => true).flatMap((group) =>
      group.items.map((item) => item.id),
    );
    const logisticsIds = capabilityModuleGroups('logistics', () => true).flatMap((group) =>
      group.items.map((item) => item.id),
    );
    const storeIds = capabilityModuleGroups('store', () => true).flatMap((group) =>
      group.items.map((item) => item.id),
    );

    expect(platformIds).toContain('platform.inventory');
    expect(logisticsIds).toContain('logistics.dashboard');
    expect(storeIds).toContain('store.billing');
  });

  it('debe mantener ids y testIds únicos', () => {
    const ids = CAPABILITY_MODULES.map((module) => module.id);
    const testIds = CAPABILITY_MODULES.map((module) => module.testId);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(testIds).size).toBe(testIds.length);
    expect(testIds.every((testId) => testId.length > 0)).toBe(true);
  });

  // Importa el árbol de rutas lazy completo: con cobertura supera el límite
  // por defecto de 5 s, así que se le da margen sin relajar la aserción.
  it('todos los links del registro resuelven a una ruta canónica /app', async () => {
    const tree = await workspaceRouteTree();
    const broken = CAPABILITY_MODULES.filter((module) => {
      const segments = module.link
        .replace(/^\/app\/?/, '')
        .split('/')
        .filter(Boolean);
      return !module.link.startsWith('/app/') || !matchesUrl(tree, segments);
    }).map((module) => `${module.id} -> ${module.link}`);

    expect(broken).toEqual([]);
  }, 15000);
});
