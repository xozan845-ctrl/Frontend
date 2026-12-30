import { PartialMatchRouteSnapshot, Route, Routes } from '@angular/router';
import { moduleGuard } from '../auth/public-api';
import { commercialScopeRoutes } from '../workspace/constants/commercial.routes';
import { companyGuard } from './guards/company/company.guard';

/** Carga perezosa de una pantalla por capacidad: el servicio/store no entra al bundle inicial. */

/** Carga perezosa de registros clínicos/genéricos. */
const clinicalRoute = (path: string, moduleId: string): Route => ({
  path,
  loadChildren: () =>
    import('../capability-resource/capability-resource.routes').then((module) =>
      module.clinicalRecordsRoutes(moduleId),
    ),
});

/** Carga perezosa del panel de inteligencia. */
const intelligenceRoute = (path: string, moduleId: string): Route => ({
  path,
  loadChildren: () =>
    import('../capability-resource/capability-resource.routes').then((module) =>
      module.intelligenceRoutes(moduleId),
    ),
});

/** Carga perezosa del programa de fidelización. */
const loyaltyProgramRoute = (path: string, moduleId: string): Route => ({
  path,
  loadChildren: () =>
    import('../capability-resource/capability-resource.routes').then((module) =>
      module.loyaltyProgramRoutes(moduleId),
    ),
});

/** Carga perezosa del canje de recompensas. */
const loyaltyRedemptionRoute = (path: string, moduleId: string): Route => ({
  path,
  loadChildren: () =>
    import('../capability-resource/capability-resource.routes').then((module) =>
      module.loyaltyRedemptionRoutes(moduleId),
    ),
});

/** Carga perezosa de accesos digitales. */
const digitalDeliveriesRoute = (path: string, moduleId: string): Route => ({
  path,
  loadChildren: () =>
    import('../capability-resource/capability-resource.routes').then((module) =>
      module.digitalDeliveriesRoutes(moduleId),
    ),
});

const capabilityRoute = (path: string, configId: string, moduleId: string): Route => ({
  path,
  loadChildren: () =>
    import('../capability-resource/capability-resource.routes').then((module) =>
      module.capabilityResourceRoutes(configId, moduleId),
    ),
});

const companySoonRoute = (
  path: string,
  title: string,
  description: string,
  icon: string,
  moduleId: string,
): Route => ({
  path,
  canActivate: [moduleGuard(moduleId)],
  loadComponent: () => import('../../../shared/ui/coming-soon/coming-soon.component'),
  data: { title, description, icon, context: 'Empresa' },
});

/** Rutas del workspace del propietario (`R-AR-12`, `R-SE-6`). */
export const COMPANY_INVITATION_ROUTES: Routes = [
  {
    // Enlaces legados de vendedor: redirige al flujo vigente de incorporación
    // en lugar de llamar a endpoints retirados.
    path: 'registro/vendedor',
    redirectTo: (route: PartialMatchRouteSnapshot) => {
      const token = route.queryParamMap.get('token')?.trim();
      return token ? `/incorporacion/${encodeURIComponent(token)}` : '/login';
    },
  },
  {
    path: 'i/:token',
    redirectTo: (route: PartialMatchRouteSnapshot) => {
      const token = route.paramMap.get('token')?.trim();
      return token ? `/incorporacion/${encodeURIComponent(token)}` : '/login';
    },
  },
  {
    // Enlace compartible para que otra persona cree su tienda en el negocio.
    path: 'crear-tienda/:token',
    loadChildren: () =>
      import('./store-invitation.routes').then((module) => module.STORE_INVITATION_ROUTES),
  },
];

export const COMPANY_WORKSPACE_ROUTE: Route = {
  path: 'empresa',
  canActivate: [companyGuard],
  loadComponent: () => import('./pages/company-shell/company-shell.component'),
  children: [
    { path: '', pathMatch: 'full', redirectTo: 'inicio' },
    {
      path: 'inicio',
      canActivate: [moduleGuard('company.dashboard')],
      loadChildren: () =>
        import('./pages/company-dashboard/company-dashboard.routes').then(
          (module) => module.COMPANY_DASHBOARD_ROUTES,
        ),
    },
    {
      path: 'ventas',
      canActivate: [moduleGuard('company.sales')],
      loadChildren: () =>
        import('../../modules/shared/sales/sales.routes').then((module) => module.SALES_ROUTES),
    },
    {
      path: 'contabilidad',
      canActivate: [moduleGuard('company.accounting')],
      loadChildren: () =>
        import('./pages/company-accounting/company-accounting.routes').then(
          (module) => module.COMPANY_ACCOUNTING_ROUTES,
        ),
    },
    {
      path: 'facturacion',
      canActivate: [moduleGuard('company.billing')],
      loadChildren: () =>
        import('../billing/billing.routes').then((module) => module.BILLING_PAGE_ROUTES),
    },
    ...commercialScopeRoutes('company'),
    capabilityRoute('cotizaciones', 'cotizaciones', 'company.quotes'),
    clinicalRoute('registros', 'company.records'),
    intelligenceRoute('inteligencia', 'company.intelligence'),

    capabilityRoute('tarjetas', 'fidelizacion-tarjetas', 'company.loyalty-cards'),
    capabilityRoute('recompensas', 'fidelizacion-recompensas', 'company.loyalty-rewards'),
    loyaltyProgramRoute('fidelizacion', 'company.loyalty-program'),
    loyaltyRedemptionRoute('canjes', 'company.loyalty-redemptions'),
    digitalDeliveriesRoute('entregas-digitales', 'company.digital-deliveries'),
    capabilityRoute('vehiculos', 'flota-vehiculos', 'company.vehicles'),
    capabilityRoute('agenda', 'agenda-citas', 'company.agenda'),
    capabilityRoute('recursos', 'agenda-recursos', 'company.agenda-recursos'),
    capabilityRoute('lotes', 'lotes', 'company.lots'),
    capabilityRoute('contratos', 'contratos', 'company.contracts'),
    capabilityRoute('suscripciones', 'suscripciones', 'company.subscriptions'),
    capabilityRoute('mesas', 'mesas', 'company.tables'),
    capabilityRoute('comandas', 'comandas', 'company.commands'),
    capabilityRoute('liquidaciones', 'liquidaciones', 'company.commissions'),
    {
      path: 'productos',
      canActivate: [moduleGuard('company.catalog')],
      loadChildren: () =>
        import('../../modules/company/catalog/catalog.routes').then(
          (module) => module.CATALOG_ROUTES,
        ),
    },
    {
      path: 'compras',
      canActivate: [moduleGuard('company.purchases')],
      loadChildren: () =>
        import('../../modules/company/purchases/purchases.routes').then(
          (module) => module.PURCHASES_ROUTES,
        ),
    },
    {
      path: 'gastos',
      canActivate: [moduleGuard('company.expenses')],
      loadChildren: () =>
        import('../../modules/company/expenses/expenses.routes').then(
          (module) => module.EXPENSES_ROUTES,
        ),
    },
    {
      path: 'caja',
      canActivate: [moduleGuard('company.cash')],
      loadChildren: () =>
        import('../../modules/company/finance/finance.routes').then((module) => module.CASH_ROUTES),
    },
    companySoonRoute(
      'salarios',
      'Salarios',
      'Nómina y pagos al equipo.',
      'fa-solid fa-users',
      'company.payroll',
    ),
    companySoonRoute(
      'proformas',
      'Proformas',
      'Cotizaciones y proformas comerciales.',
      'fa-solid fa-file-lines',
      'company.quotes',
    ),
    {
      path: 'impuestos',
      canActivate: [moduleGuard('company.taxes')],
      loadChildren: () =>
        import('./pages/company-taxes/company-taxes.routes').then((module) => module.TAXES_ROUTES),
    },
    {
      path: 'estadisticas',
      canActivate: [moduleGuard('company.analytics')],
      loadChildren: () =>
        import('./pages/company-analytics/company-analytics.routes').then(
          (module) => module.COMPANY_ANALYTICS_ROUTES,
        ),
    },
    companySoonRoute(
      'notificaciones',
      'Notificaciones',
      'Alertas relevantes de tu empresa.',
      'fa-solid fa-bell',
      'company.notifications',
    ),
    {
      path: 'negocios',
      loadChildren: () =>
        import('./pages/company-businesses/company-businesses.routes').then(
          (module) => module.COMPANY_BUSINESSES_ROUTES,
        ),
    },
    {
      path: 'tiendas',
      canActivate: [moduleGuard('company.stores')],
      loadChildren: () =>
        import('./company-stores.routes').then((module) => module.COMPANY_STORES_ROUTES),
    },
    {
      path: 'personal',
      loadChildren: () =>
        import('./pages/company-personal/company-personal.routes').then(
          (module) => module.COMPANY_PERSONAL_ROUTES,
        ),
    },
    {
      path: 'vendedores',
      redirectTo: 'personal',
      pathMatch: 'full',
    },
    {
      path: 'logistica',
      canActivate: [moduleGuard('company.logistics')],
      loadChildren: () =>
        import('../logistica/logistica.routes').then((module) => module.LOGISTICA_ROUTES),
    },
    {
      path: 'configuracion',
      canActivate: [moduleGuard('company.settings')],
      loadComponent: () => import('./pages/company-settings/company-settings.component'),
    },
    companySoonRoute(
      'ayuda',
      'Ayuda y soporte',
      'Guías y canales de soporte para tu empresa.',
      'fa-solid fa-circle-question',
      'company.help',
    ),
  ],
};

export const COMPANY_ROUTES: Routes = [...COMPANY_INVITATION_ROUTES, COMPANY_WORKSPACE_ROUTE];
