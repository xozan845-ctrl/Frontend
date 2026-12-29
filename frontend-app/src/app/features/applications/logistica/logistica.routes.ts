import { Route, Routes } from '@angular/router';
import { logisticsGuard } from './guards/logistics/logistics.guard';
import { LOGISTICS_COMPANY_REPOSITORY } from './repositories/logistics-company.repository';
import { LogisticsCompanyService } from './services/logistics-company/logistics-company.service';
import { fieldGuard } from '../auth/public-api';
import { CONFIGURACION_REPOSITORY } from './repositories/configuracion.repository';
import { ENVIO_REPOSITORY } from './repositories/envio.repository';
import { CLIENTE_REPOSITORY } from './repositories/cliente.repository';
import { INCIDENCIA_REPOSITORY } from './repositories/incidencia.repository';
import { PEDIDO_REPOSITORY } from './repositories/pedido.repository';
import { PERSONAL_REPOSITORY } from './repositories/personal.repository';
import { REPORTE_REPOSITORY } from './repositories/reporte.repository';
import { RUTA_REPOSITORY } from './repositories/ruta.repository';
import { ZONA_REPOSITORY } from './repositories/zona.repository';
import { ConfiguracionService } from './services/configuracion/configuracion.service';
import { EnvioService } from './services/envio/envio.service';
import { ClienteService } from './services/cliente/cliente.service';
import { IncidenciaService } from './services/incidencia/incidencia.service';
import { PedidoService } from './services/pedido/pedido.service';
import { PersonalService } from './services/personal/personal.service';
import { ReporteService } from './services/reporte/reporte.service';
import { RutaService } from './services/ruta/ruta.service';
import { ZonaService } from './services/zona/zona.service';
import { ConfiguracionStore } from './state/configuracion/configuracion.store';
import { EnviosStore } from './state/envios/envios.store';
import { ClientesStore } from './state/clientes/clientes.store';
import { IncidenciasStore } from './state/incidencias/incidencias.store';
import { LogisticaDashboardStore } from './state/logistica-dashboard/logistica-dashboard.store';
import { LogisticsCompanyStore } from './state/logistics-company/logistics-company.store';
import { PedidosStore } from './state/pedidos/pedidos.store';
import { PersonalStore } from './state/personal/personal.store';
import { ReportesStore } from './state/reportes/reportes.store';
import { RutasStore } from './state/rutas/rutas.store';
import { ZonasStore } from './state/zonas/zonas.store';

/** Carga perezosa de una pantalla por capacidad. */
/** Carga perezosa de la prueba de entrega. */
const podRoute = (path: string, moduleId: string): Route => ({
  path,
  loadChildren: () =>
    import('../capability-resource/capability-resource.routes').then((module) =>
      module.podRoutes(moduleId),
    ),
});

const capabilityRoute = (path: string, configId: string, moduleId: string): Route => ({
  path,
  loadChildren: () =>
    import('../capability-resource/capability-resource.routes').then((module) =>
      module.capabilityResourceRoutes(configId, moduleId),
    ),
});

/**
 * Rutas del módulo de logística (ADR-25, `R-AR-12`, `R-LZ-1`): se cargan con
 * `loadChildren` desde `app.routes.ts` para que el mapa, los componentes y el
 * store no formen parte del bundle inicial. El shell aporta el sidebar del
 * boceto y las secciones sin fase responden con una página "En construcción"
 * en lugar de enlaces muertos (`R-UX-1`).
 */
export const LOGISTICA_ROUTES: Routes = [
  {
    path: '',
    canActivate: [logisticsGuard],
    data: { workspace: 'logistics' },
    loadComponent: () => import('./pages/logistica-shell/logistica-shell.component'),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'crear',
        canActivate: [logisticsGuard],
        providers: [
          LogisticsCompanyStore,
          { provide: LOGISTICS_COMPANY_REPOSITORY, useClass: LogisticsCompanyService },
        ],
        loadComponent: () =>
          import('./pages/logistics-company-onboarding/logistics-company-onboarding.component'),
      },
      {
        path: 'dashboard',
        providers: [
          LogisticaDashboardStore,
          { provide: ENVIO_REPOSITORY, useClass: EnvioService },
          { provide: RUTA_REPOSITORY, useClass: RutaService },
          { provide: PERSONAL_REPOSITORY, useClass: PersonalService },
          { provide: INCIDENCIA_REPOSITORY, useClass: IncidenciaService },
        ],
        loadComponent: () => import('./pages/dashboard/dashboard.component'),
      },
      {
        path: 'envios',
        canActivate: [logisticsGuard],
        // El store y su puerto viven al alcance de la ruta y se liberan al salir.
        providers: [EnviosStore, { provide: ENVIO_REPOSITORY, useClass: EnvioService }],
        loadComponent: () => import('./pages/envios/envios.component'),
      },
      {
        path: 'mapa-clientes',
        canActivate: [fieldGuard],
        providers: [ClientesStore, { provide: CLIENTE_REPOSITORY, useClass: ClienteService }],
        loadComponent: () => import('./pages/mapa-clientes/mapa-clientes.component'),
      },
      capabilityRoute('vehiculos', 'flota-vehiculos', 'logistics.vehicles'),
      podRoute('prueba-entrega', 'logistics.pod'),
      {
        path: 'rutas',
        canActivate: [fieldGuard],
        providers: [RutasStore, { provide: RUTA_REPOSITORY, useClass: RutaService }],
        loadComponent: () => import('./pages/rutas/rutas.component'),
      },
      {
        path: 'pedidos',
        canActivate: [fieldGuard],
        providers: [PedidosStore, { provide: PEDIDO_REPOSITORY, useClass: PedidoService }],
        loadComponent: () => import('./pages/pedidos/pedidos.component'),
      },
      {
        path: 'repartidores',
        canActivate: [fieldGuard],
        providers: [PersonalStore, { provide: PERSONAL_REPOSITORY, useClass: PersonalService }],
        loadComponent: () => import('./pages/personal/personal.component'),
      },
      {
        path: 'zonas',
        canActivate: [fieldGuard],
        providers: [ZonasStore, { provide: ZONA_REPOSITORY, useClass: ZonaService }],
        loadComponent: () => import('./pages/zonas/zonas.component'),
      },
      {
        path: 'incidencias',
        canActivate: [fieldGuard],
        providers: [
          IncidenciasStore,
          { provide: INCIDENCIA_REPOSITORY, useClass: IncidenciaService },
        ],
        loadComponent: () => import('./pages/incidencias/incidencias.component'),
      },
      {
        path: 'reportes',
        canActivate: [fieldGuard],
        providers: [ReportesStore, { provide: REPORTE_REPOSITORY, useClass: ReporteService }],
        loadComponent: () => import('./pages/reportes/reportes.component'),
      },
      {
        path: 'configuracion',
        canActivate: [fieldGuard],
        providers: [
          ConfiguracionStore,
          { provide: CONFIGURACION_REPOSITORY, useClass: ConfiguracionService },
        ],
        loadComponent: () => import('./pages/configuracion/configuracion.component'),
      },
    ],
  },
];
