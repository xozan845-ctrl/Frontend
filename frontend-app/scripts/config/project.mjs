/**
 * config/project.mjs — Frontend (Quantum Store)
 * ──────────────────────────────────────────────────────────────────────────────
 * Datos y política específicos de ESTE proyecto para el motor de reglas
 * (`scripts/engine/`). Es la capa de configuración: solo datos, sin lógica del
 * motor. Al portar el motor a otro repo Angular se edita este archivo (y
 * `manifest.mjs` + `baseline.mjs`); `scripts/engine/` no se toca.
 * ──────────────────────────────────────────────────────────────────────────────
 */

/** Rama principal del repositorio. */
export const MAIN_BRANCH = 'main';

/** Árbol normativo de reglas (lo lee el motor para el reporte de cobertura). */
export const RULES_DIR = 'docs/rules';

/** Raíz del código Angular, relativa a `frontend-app/`. */
export const APP_SRC_DIR = 'src/app';

/**
 * Features operativas de Retail (R-AR-23): sus datos viven en Core Engine.
 * La lista es deliberadamente por prefijo para cubrir dominios, aplicaciones y
 * módulos de composición del mismo flujo. Al cerrar una fase se elimina la
 * deuda correspondiente del baseline; añadir una feature aquí es una decisión
 * de producto, no una excepción.
 */
export const RETAIL_OPERATIONAL_FEATURES = [
  'src/app/features/domains/finance/',
  'src/app/features/domains/purchases/',
  'src/app/features/domains/expenses/',
  'src/app/features/domains/banks/',
  'src/app/features/domains/payables/',
  'src/app/features/domains/clients/',
  'src/app/features/domains/company-sales/',
  'src/app/features/domains/company-catalog/',
  'src/app/features/applications/billing/',
  'src/app/features/applications/logistica/',
  'src/app/features/modules/company/finance/',
  'src/app/features/modules/company/purchases/',
  'src/app/features/modules/shared/banks/',
  'src/app/features/modules/shared/sales/',
];

/**
 * Archivos que SÍ pueden declarar `interface`/`type`/`enum`.
 * El resto son archivos de implementación: los tipos deben vivir aparte.
 */
export const TYPE_DECLARATION_FILE_PATTERNS = [
  /\/models\//,
  /\.model\.ts$/,
  /\.dto\.ts$/,
  /\.types\.ts$/,
  /\.port\.ts$/,
  /\.state\.ts$/,
  /\.repository\.ts$/,
  /\.spec\.ts$/,
  /public-api\.ts$/,
  /public-ui\.ts$/,
];

/**
 * Capas de un feature (`features/<grupo>/<feature>/<capa>/`). Cada capa declara qué
 * capas del MISMO feature puede importar. `null` = sin restricción dentro del
 * feature (sujeto a las reglas globales).
 */
export const FEATURE_LAYER_DEPENDENCIES = {
  models: new Set(['models']),
  repositories: new Set(['models', 'repositories']),
  adapters: new Set(['models', 'adapters', 'constants']),
  services: new Set(['models', 'repositories', 'adapters', 'services', 'constants']),
  state: new Set(['models', 'repositories', 'services', 'adapters', 'mocks', 'state', 'constants']),
  pages: new Set([
    'models',
    'state',
    'pages',
    'components',
    'constants',
    'guards',
    'interceptors',
    'resolvers',
  ]),
  components: new Set(['models', 'components', 'constants']),
  pipes: new Set(['models', 'pipes']),
  guards: new Set(['models', 'services', 'repositories', 'state', 'guards']),
  interceptors: new Set([
    'models',
    'services',
    'repositories',
    'state',
    'guards',
    'constants',
    'interceptors',
  ]),
  resolvers: new Set(['models', 'services', 'repositories', 'state', 'resolvers']),
  constants: new Set(['models', 'constants']),
  mocks: new Set(['models', 'mocks', 'constants']),
};

/**
 * Capas admitidas dentro de `features/<grupo>/<feature>/` (R-AR-16). Cualquier carpeta
 * nueva debe añadirse aquí y al contrato del feature.
 */
export const FEATURE_ALLOWED_LAYERS = new Set([
  'pages',
  'components',
  'state',
  'services',
  'repositories',
  'adapters',
  'models',
  'constants',
  'mocks',
  'pipes',
  'guards',
  'interceptors',
  'resolvers',
]);

/** Archivos admitidos en la raíz de un feature, además de `<feature>.routes.ts`. */
export const FEATURE_ALLOWED_ROOT_FILES = new Set([
  'public-api.ts',
  'public-ui.ts',
  'README.md',
  'company-vendors.routes.ts',
  'company-stores.routes.ts',
  'seller-invitation.routes.ts',
]);

/** Grupos físicos permitidos directamente bajo `src/app/features/` (R-AR-17). */
export const FEATURE_ALLOWED_DIRECTORIES = new Set(['applications', 'domains', 'modules']);

/** La raíz de cada grupo solo admite su README de responsabilidad. */
export const FEATURE_GROUP_ALLOWED_ROOT_FILES = new Set(['README.md']);

/**
 * Contrato estructural de cada feature (R-AR-16): tipo, capas obligatorias y
 * API pública. `kind` distingue explícitamente dominios reutilizables,
 * features de aplicación y módulos de composición. `layers` es también el
 * conjunto cerrado de capas: añadir o quitar una capa exige actualizar este
 * contrato en el mismo PR.
 */
export const FEATURE_CONTRACTS = {
  account: {
    kind: 'application',
    layers: ['components', 'models', 'pages', 'state'],
    publicApi: false,
    publicUi: false,
  },
  admin: {
    kind: 'application',
    layers: ['adapters', 'models', 'pages', 'repositories', 'services', 'state'],
    publicApi: false,
    publicUi: false,
  },
  'ai-scraper': {
    kind: 'application',
    layers: [
      'adapters',
      'components',
      'constants',
      'interceptors',
      'models',
      'pages',
      'repositories',
      'services',
      'state',
    ],
    publicApi: true,
    publicUi: false,
  },
  auth: {
    kind: 'application',
    layers: ['guards', 'interceptors', 'pages'],
    publicApi: true,
    publicUi: false,
  },
  session: {
    kind: 'domain',
    layers: ['adapters', 'models', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  'file-storage': {
    kind: 'domain',
    layers: ['adapters', 'models', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  capabilities: {
    kind: 'domain',
    layers: ['adapters', 'models', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  navigation: {
    kind: 'domain',
    layers: ['state'],
    publicApi: true,
    publicUi: false,
  },
  catalog: {
    kind: 'domain',
    layers: ['adapters', 'models', 'repositories', 'services'],
    publicApi: true,
    publicUi: false,
  },
  'company-catalog': {
    kind: 'domain',
    layers: ['adapters', 'constants', 'models', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  'company-sales': {
    kind: 'domain',
    layers: ['adapters', 'constants', 'models', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  'store-sales': {
    kind: 'domain',
    layers: ['adapters', 'constants', 'models', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  storefront: {
    kind: 'domain',
    layers: ['adapters', 'constants', 'models', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  billing: {
    kind: 'application',
    layers: [
      'adapters',
      'components',
      'constants',
      'models',
      'pages',
      'repositories',
      'services',
      'state',
    ],
    publicApi: true,
    publicUi: false,
  },
  clients: {
    kind: 'domain',
    layers: ['adapters', 'constants', 'models', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  'capability-resource': {
    kind: 'application',
    layers: ['components', 'constants', 'models', 'pages', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  'modules/shared/clients': {
    kind: 'module',
    layers: ['components', 'pages'],
    publicApi: false,
    publicUi: false,
  },
  'modules/shared/sales': {
    kind: 'module',
    layers: ['components', 'pages'],
    publicApi: false,
    publicUi: false,
  },
  'modules/company/catalog': {
    kind: 'module',
    layers: ['components', 'pages'],
    publicApi: false,
    publicUi: false,
  },
  'modules/company/finance': {
    kind: 'module',
    layers: ['components', 'pages'],
    publicApi: false,
    publicUi: false,
  },
  'modules/company/expenses': {
    kind: 'module',
    layers: ['components', 'pages'],
    publicApi: false,
    publicUi: false,
  },
  'modules/company/purchases': {
    kind: 'module',
    layers: ['components', 'pages'],
    publicApi: false,
    publicUi: false,
  },
  'modules/shared/payables': {
    kind: 'module',
    layers: ['components', 'pages'],
    publicApi: false,
    publicUi: false,
  },
  'modules/shared/banks': {
    kind: 'module',
    layers: ['components', 'pages'],
    publicApi: false,
    publicUi: false,
  },
  'modules/shared/barcodes': {
    kind: 'module',
    layers: ['components', 'pages'],
    publicApi: false,
    publicUi: false,
  },
  'modules/shared/credits': {
    kind: 'module',
    layers: ['components', 'pages'],
    publicApi: false,
    publicUi: false,
  },
  'modules/shared/reports': {
    kind: 'module',
    layers: ['pages'],
    publicApi: false,
    publicUi: false,
  },
  reports: {
    kind: 'domain',
    layers: ['adapters', 'models', 'repositories', 'state'],
    publicApi: true,
    publicUi: false,
  },
  credits: {
    kind: 'domain',
    layers: ['adapters', 'constants', 'models', 'state'],
    publicApi: true,
    publicUi: false,
  },
  barcodes: {
    kind: 'domain',
    layers: ['adapters', 'constants', 'models', 'state'],
    publicApi: true,
    publicUi: false,
  },
  banks: {
    kind: 'domain',
    layers: ['adapters', 'constants', 'models', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  payables: {
    kind: 'domain',
    layers: ['adapters', 'constants', 'models', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  expenses: {
    kind: 'domain',
    layers: ['adapters', 'constants', 'models', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  purchases: {
    kind: 'domain',
    layers: ['adapters', 'constants', 'models', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  finance: {
    kind: 'domain',
    layers: ['adapters', 'constants', 'models', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  orders: {
    kind: 'domain',
    layers: ['adapters', 'models'],
    publicApi: true,
    publicUi: false,
  },
  cart: {
    kind: 'application',
    layers: ['adapters', 'models', 'pages', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  company: {
    kind: 'application',
    layers: [
      'adapters',
      'components',
      'constants',
      'guards',
      'models',
      'pages',
      'repositories',
      'services',
      'state',
    ],
    publicApi: true,
    publicUi: false,
  },
  home: { kind: 'application', layers: ['pages'], publicApi: false, publicUi: false },
  'media-background': {
    kind: 'domain',
    layers: ['adapters', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  logistica: {
    kind: 'application',
    layers: [
      'adapters',
      'components',
      'constants',
      'guards',
      'mocks',
      'models',
      'pages',
      'repositories',
      'services',
      'state',
    ],
    publicApi: false,
    publicUi: false,
  },
  plans: {
    kind: 'application',
    layers: ['components', 'constants', 'models', 'pages'],
    publicApi: false,
    publicUi: false,
  },
  shop: {
    kind: 'application',
    layers: ['components', 'pages', 'resolvers', 'state'],
    publicApi: true,
    publicUi: true,
  },
  storage: {
    kind: 'application',
    layers: ['pages'],
    publicApi: true,
    publicUi: false,
  },
  onboarding: {
    kind: 'application',
    layers: ['adapters', 'components', 'models', 'pages', 'repositories', 'services', 'state'],
    publicApi: true,
    publicUi: false,
  },
  store: {
    kind: 'application',
    layers: ['components', 'constants', 'guards', 'pages', 'state'],
    publicApi: true,
    publicUi: true,
  },
  workspace: {
    kind: 'application',
    layers: ['constants', 'guards'],
    publicApi: false,
    publicUi: false,
  },
  wishlist: { kind: 'application', layers: ['pages'], publicApi: true, publicUi: false },
};

/** Ficheros raíz de un feature que se consideran capa `root`. */
export const FEATURE_ROOT_FILES = new Set(['public-api.ts', 'public-ui.ts']);

/** Estructura permitida directamente bajo `src/app/` (R-AR-17). */
export const APP_ROOT_ALLOWED_DIRECTORIES = new Set(['core', 'features', 'layout', 'shared']);

export const APP_ROOT_ALLOWED_FILES = new Set([
  'README.md',
  'app.component.css',
  'app.component.html',
  'app.component.spec.ts',
  'app.component.ts',
  'app.config.ts',
  'app.routes.ts',
]);

/** Capas transversales permitidas directamente bajo cada frontera global. */
export const APP_LAYER_ALLOWED_DIRECTORIES = {
  core: new Set(['config', 'constants', 'models', 'services', 'workspace']),
  shared: new Set([
    'banks',
    'barcodes',
    'clients',
    'credits',
    'directives',
    'orders',
    'payables',
    'pipes',
    'reports',
    'ui',
  ]),
  layout: new Set(['footer', 'header']),
};

/** `core/shared/layout` solo admiten README en su raíz. */
export const APP_LAYER_ALLOWED_ROOT_FILES = new Set(['README.md']);

/** Estructura del motor de gobernanza (`scripts/`, R-AR-19). */
export const SCRIPTS_ALLOWED_DIRECTORIES = new Set(['commands', 'config', 'engine', 'rules']);

export const SCRIPTS_ALLOWED_ROOT_FILES = new Set(['README.md', 'check-rules.mjs', 'cli.mjs']);

/** Ficheros de composición exentos de las reglas de capas. */
export const COMPOSITION_FILES = new Set(['src/app/app.config.ts', 'src/app/app.routes.ts']);

/** Ficheros donde está permitido inyectar `HttpClient` (R-AR-8). */
export const HTTP_CLIENT_ALLOWED = [
  /\.service\.ts$/,
  /\/services\//,
  /\/interceptors\//,
  /\.spec\.ts$/,
];

/** Archivos de composición de rutas: pueden importar guards de otro feature. */
export const ROUTES_FILE = /(^|\/)[^/]+\.routes\.ts$/;

/** Hosts/enlaces no-API permitidos sin pasar por configuración. */
export const HARDCODED_URL_ALLOWLIST = [/^https:\/\/wa\.me\//, /^https:\/\/www\.w3\.org\//];

/** Prefijos de imports externos permitidos en `models/` (R-CX-4: dominio puro). */
export const MODEL_ALLOWED_EXTERNAL = [];

/**
 * Carpetas de capa donde una unidad lógica con ≥ 2 archivos debe vivir en su
 * propia subcarpeta `<unidad>/` (R-AR-14).
 */
export const UNIT_LAYERS = new Set([
  'state',
  'services',
  'repositories',
  'adapters',
  'guards',
  'interceptors',
  'resolvers',
]);

/** Mínimo de archivos de una unidad para exigir subcarpeta (R-AR-14). */
export const MIN_UNIT_FILES = 2;

/**
 * Suelo de cobertura verificada del motor (R-DO-9): nº mínimo de IDs de regla
 * con check ejecutable real. Súbelo al añadir validadores; nunca lo bajes para
 * silenciar una regresión.
 */
export const COVERAGE_MIN_VERIFIED = 50;

/**
 * Cobertura mínima de los requisitos del sistema visual Glass (R-UX-7).
 * Se calcula sobre hallazgos reales: cada requisito debe estar cubierto y sin
 * incumplimientos. No es un porcentaje del motor global de reglas.
 */
export const GLASS_MIN_COVERAGE = 100;

/**
 * Raíces de `src/app` ya adoptadas por R-UX-8. El ratchet falla si una de
 * ellas vuelve a usar superficies crudas. Al migrar un área, añádela aquí y
 * baja `GLASS_ADOPTION_PENDING_MAX` al nuevo backlog.
 */
export const GLASS_ADOPTION_ADOPTED = [
  'layout/header',
  'layout/footer',
  'features/applications/home/pages/store-entry',
  'features/applications/company/pages/company-shell',
  'features/applications/logistica/pages/logistica-shell',
  'features/applications/store/pages/vendor-shell',
  'features/modules/shared/barcodes',
  'features/modules/shared/credits',
  'features/modules/shared/reports',
  'features/applications/admin',
  'features/applications/storage',
  'shared/orders',
  'features/applications/auth',
  'features/applications/plans',
  'features/applications/onboarding',
  'features/applications/home/pages/home',
  'features/applications/ai-scraper',
  'features/applications/wishlist',
  'shared/pipes',
  'shared/ui',
  'features/modules/company/expenses',
  'features/applications/store',
  'features/modules/shared/clients',
  'features/applications/capability-resource',
  'features/applications/billing',
  'features/applications/cart',
  'features/applications/company',
  'features/applications/logistica',
  'features/modules/company/finance',
  'features/modules/shared/sales',
  'features/modules/company/purchases',
  'features/modules/company/catalog',
  'features/applications/shop',
  'features/applications/account',
  'features/modules/shared/banks',
  'features/modules/shared/payables',
];

/** Techo del backlog de superficies pendientes (solo puede bajar). */
export const GLASS_ADOPTION_PENDING_MAX = 0;

/**
 * README.md obligatorios en los directorios con contrato propio (R-DO-7).
 * Rutas relativas a `frontend-app/`. Las áreas de `docs/rules` se validan
 * aparte por su convención `README.md` + `NN-tema.md` (R-DO-6).
 */
export const REQUIRED_READMES = [
  'README.md',
  'docs/README.md',
  'scripts/README.md',
  'src/app/README.md',
  'src/app/core/README.md',
  'src/app/shared/README.md',
  'src/app/layout/README.md',
  'src/app/features/README.md',
  'src/app/features/applications/README.md',
  'src/app/features/domains/README.md',
  'src/app/features/modules/README.md',
  'src/app/features/modules/shared/README.md',
  'src/app/features/modules/company/README.md',
];

/**
 * Tipos de Conventional Commits admitidos (R-GC-1). `audit` no está admitido:
 * la auditoría se documenta con `docs(...)`.
 */
export const ALLOWED_COMMIT_TYPES = [
  'feat',
  'fix',
  'docs',
  'test',
  'refactor',
  'perf',
  'style',
  'ci',
  'build',
  'chore',
];

/**
 * Ámbitos reales del repo (R-GC-1): features, capas/piezas y áreas de
 * gobernanza/entrega/documentación.
 */
export const ALLOWED_COMMIT_SCOPES = [
  // Features
  'account',
  'admin',
  'ai-scraper',
  'auth',
  'billing',
  'cart',
  'checkout',
  'clients',
  'company',
  'finance',
  'expenses',
  'cash',
  'purchases',
  'banks',
  'barcodes',
  'credits',
  'reports',
  'payables',
  'home',
  'logistica',
  'media-background',
  'plans',
  'shop',
  'pwa',
  'onboarding',
  'store',
  'wishlist',
  'workspace',
  // Capas y piezas de la app
  'adapters',
  'api',
  'components',
  'config',
  'core',
  'features',
  'footer',
  'guards',
  'images',
  'interceptors',
  'layout',
  'mocks',
  'models',
  'header',
  'orders',
  'repositories',
  'resolvers',
  'routing',
  'services',
  'shared',
  'shared-ui',
  'state',
  'storefront',
  'ui',
  // Gobernanza, entrega y documentación
  'architecture',
  'audit',
  'cd',
  'ci',
  'cobertura',
  'contrato',
  'decisiones',
  'deps',
  'di',
  'docs',
  'e2e',
  'git',
  'lifecycle',
  'packaging',
  'release',
  'rendimiento',
  'robustez',
  'rules',
  'security',
  'seo',
  'structure',
  'test',
  'tsconfig',
];

/**
 * Compuertas de sincronización docs↔código (R-DO-8). Cada compuerta se activa
 * si el PR toca archivos que cumplen `when` (y no `exclude`); en ese caso exige
 * al menos un archivo que cumpla `require`.
 */
export const DOCS_SYNC_GATES = [
  {
    id: 'app-logic',
    when: [
      /^frontend-app\/src\/app\/core\//,
      /^frontend-app\/src\/app\/features\/[^/]+\/(services|state|repositories|adapters|models|guards|interceptors|resolvers)\//,
      /^frontend-app\/src\/app\/app\.(config|routes)\.ts$/,
      /^frontend-app\/src\/app\/features\/[^/]+\/[^/]+\.routes\.ts$/,
      /^frontend-app\/src\/environments\//,
    ],
    exclude: [/\.spec\.ts$/],
    require: [
      /^frontend-app\/docs\/rules\/(architecture|frontend|ui|security|test)\/.+\.md$/,
      /^frontend-app\/docs\/decisiones\.md$/,
      /^frontend-app\/src\/app\/.+README\.md$/,
      /^frontend-app\/README\.md$/,
      /^README\.md$/,
    ],
    reason:
      'Los cambios de lógica/contratos deben reflejarse en la documentación del área (docs/rules de arquitectura/frontend/ui/security/test), un ADR o el README de la capa.',
  },
  {
    id: 'governance',
    when: [/^frontend-app\/scripts\/.+\.(mjs|ts)$/],
    exclude: [/\.test\.mjs$/],
    require: [/^frontend-app\/scripts\/README\.md$/, /^frontend-app\/docs\/rules\/.+\.md$/],
    reason:
      'Los cambios del motor de gobernanza deben actualizar scripts/README o las reglas de docs/rules (no cualquier doc).',
  },
  {
    id: 'ci',
    when: [/^\.github\/workflows\/.+\.ya?ml$/],
    require: [/^frontend-app\/docs\/rules\/ci\/.+\.md$/, /^frontend-app\/scripts\/README\.md$/],
    reason: 'Los cambios de CI deben reflejarse en docs/rules/ci o scripts/README.',
  },
  {
    id: 'visual-system',
    when: [/^frontend-app\/src\/styles\.css$/],
    require: [/^frontend-app\/docs\/rules\/ui\/.+\.md$/],
    reason: 'Los cambios del sistema visual global deben reflejarse en docs/rules/ui (R-UX-7).',
  },
];

/**
 * Excepciones justificadas al gate de docs (R-DO-8). Cada entrada debe incluir
 * un motivo y se revisa en el PR; no se usa para saltarse la documentación.
 */
export const DOCS_SYNC_EXEMPTIONS = [];
