import { test as base, expect, type Page } from '@playwright/test';
import { mockApi } from './api-mock';
const test = base.extend<{ consoleIssues: string[] }>({
  consoleIssues: [
    async ({ page }, use) => {
      const issues: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning')
          issues.push(`${message.type()}: ${message.text()}`);
      });
      page.on('pageerror', (error) => issues.push(`pageerror: ${error.message}`));
      await use(issues);
      expect(
        issues.filter((issue) => !issue.startsWith('warning: business_configuration_unsupported')),
      ).toEqual([]);
    },
    { auto: true },
  ],
});
const COMPANY = '22222222-2222-4222-8222-222222222222';
const USER = '11111111-1111-4111-8111-111111111111';
const RETAIL = '33333333-3333-4333-8333-333333333333';
const PHARMACY = '44444444-4444-4444-8444-444444444444';
const business = (id: string) => ({
  id,
  empresa_id: COMPANY,
  codigo: id === RETAIL ? 'principal' : 'farmacia',
  nombre: id === RETAIL ? 'Negocio Retail' : 'Negocio Farmacia',
  vertical_id: id === RETAIL ? 'retail' : 'farmacia',
  pack_codigo: id === RETAIL ? 'pack_retail' : 'pack_farmacia',
  pack_version: 1,
  estado: 'activo',
  es_predeterminado: id === RETAIL,
});
const pack = {
  codigo: 'pack_retail',
  version: 1,
  vertical_codigo: 'retail',
  nombre: 'Comercio',
  config: {},
  regiones: [{ codigo: 'NI' }],
};

async function fixture(
  page: Page,
  options: { multiple?: boolean; withoutCompany?: boolean; mismatch?: boolean } = {},
) {
  await mockApi(page);
  let active = options.multiple || options.withoutCompany ? undefined : RETAIL;
  let company = options.withoutCompany ? undefined : COMPANY;
  let rotation = 0;
  const changes: string[] = [];
  const companyPosts: unknown[] = [];
  let businessPosts = 0;
  let storePosts = 0;
  const session = () => ({
    data: {
      access_token: `access-${rotation}`,
      refresh_token: `refresh-${rotation}`,
      expira_en: 900,
      usuario: {
        id: USER,
        nombre: 'Empresario de prueba',
        correo: 'empresa@example.invalid',
        rol: 'empresario',
        tenant_id: company,
        negocio_id: active,
        permisos: ['catalogo.leer'],
      },
    },
  });
  await page.route('**/api/v2/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace('/api/v2', '');
    const respond = (data: unknown, status = 200) => route.fulfill({ status, json: data });
    if (path === '/auth/login' || path === '/auth/refresh') return respond(session(), 201);
    if (path === '/auth/logout') {
      expect(request.headers()['authorization']).toBe(`Bearer access-${rotation}`);
      expect(request.postDataJSON()).toEqual({ refresh_token: `refresh-${rotation}` });
      return respond({ data: null });
    }
    if (path === '/auth/negocios')
      return respond({
        data: options.multiple ? [business(RETAIL), business(PHARMACY)] : [business(RETAIL)],
      });
    if (path === '/auth/negocio-activo') {
      const body = request.postDataJSON() as { negocio_id: string; refresh_token: string };
      if (![RETAIL, PHARMACY].includes(body.negocio_id))
        return respond({ codigo: 'ACCESO_DENEGADO', mensaje: 'Negocio ajeno' }, 403);
      expect(body.refresh_token).toBe(`refresh-${rotation}`);
      active = body.negocio_id;
      rotation++;
      changes.push(active);
      return respond(session(), 201);
    }
    const manifest = path.match(/^\/empresas\/[^/]+\/negocios\/([^/]+)\/features$/);
    if (manifest) {
      const id = manifest[1];
      const row = business(id);
      const catalog = id === RETAIL;
      const feature = catalog ? 'catalogo.items' : 'agenda.citas';
      return respond({
        data: {
          empresa_id: COMPANY,
          negocio_id: id,
          vertical_id: options.mismatch ? 'invalida' : row.vertical_id,
          pack: { codigo: row.pack_codigo, version: 1, nombre: row.nombre, config: {} },
          modelos: [],
          capacidades: [
            {
              codigo: catalog ? 'catalogo_items' : 'agenda_recursos',
              nombre: 'Capacidad',
              modulo: catalog ? 'item' : 'scheduling',
              activo: true,
              config: {},
              features: [feature],
            },
          ],
          features: [feature],
        },
      });
    }
    if (path === `/empresas/${COMPANY}/negocios`) {
      if (request.method() === 'POST') {
        businessPosts++;
        return respond({ data: { ...business(PHARMACY), ...request.postDataJSON() } }, 201);
      }
      return respond({ data: [business(RETAIL), business(PHARMACY)] });
    }
    if (path === `/empresas/${COMPANY}`)
      return respond({
        data: {
          id: COMPANY,
          nombre: 'Empresa de prueba',
          slug: 'empresa-prueba',
          estado: 'activa',
          tipo: 'comercial',
          modalidad_logistica: 'plataforma',
        },
      });
    if (path === '/packs/verticales')
      return respond({
        data: [
          { codigo: 'retail', nombre: 'Comercio', modelo_operacion: 'comercio', activo: true },
        ],
      });
    if (path === '/packs') return respond({ data: [pack] });
    if (path === '/packs/pack_retail/1') return respond({ data: pack });
    if (path === '/vendedores/tienda' && request.method() === 'POST') {
      storePosts++;
      expect(request.headers()['authorization']).toBe('Bearer access-0');
      return respond(
        {
          data: {
            id: 'tienda-nueva',
            vendedor_id: USER,
            nombre: 'Tienda Nueva',
            descripcion: 'Canal de venta',
          },
        },
        201,
      );
    }
    if (path === '/empresas' && request.method() === 'POST') {
      companyPosts.push(request.postDataJSON());
      company = COMPANY;
      active = RETAIL;
      return respond({ data: { id: COMPANY } }, 201);
    }
    return route.fallback();
  });
  return {
    changes,
    companyPosts,
    businessPosts: () => businessPosts,
    storePosts: () => storePosts,
  };
}
async function login(page: Page, returnUrl = '/app/contexto') {
  await page.goto(`/login?returnUrl=${encodeURIComponent(returnUrl)}`);
  await page.locator('#email').fill('empresa@example.invalid');
  await page.locator('#password').fill('ClaveSegura2026!');
  await page.getByRole('button', { name: 'Ingresar' }).click();
}
test('anónimo entra al acceso y la tienda conserva su catálogo público', async ({ page }) => {
  await fixture(page);
  await page.goto('/');
  await expect(page).toHaveURL(/\/login/);
  await page.goto('/tienda/tienda-demo');
  await expect(page).toHaveURL(/\/tienda\/tienda-demo\/shop/);
});
test('un único negocio entra sin selector obligatorio', async ({ page }) => {
  await fixture(page);
  await login(page, '/app');
  await expect(page).toHaveURL(/\/app\/empresa\/productos/);
  await expect(page.getByTestId('business-select')).toHaveCount(0);
});
test('dos negocios cambian sesión y módulos sin compartir capacidades', async ({
  page,
  consoleIssues,
}) => {
  const state = await fixture(page, { multiple: true });
  await login(page);
  await page.getByTestId('business-select').selectOption(RETAIL);
  await expect(page.getByRole('main')).toHaveCount(1);
  await page.getByTestId('business-switch').click();
  await expect(page.getByTestId('active-business-name')).toContainText('Negocio Retail');
  await expect(
    page.getByRole('link', { name: 'Productos / Servicios', exact: true }),
  ).toBeVisible();
  await page.getByTestId('business-select').selectOption(PHARMACY);
  await page.getByTestId('business-switch').click();
  await expect(page.getByTestId('active-business-name')).toContainText('Negocio Farmacia');
  await expect(page.getByRole('link', { name: 'Productos / Servicios', exact: true })).toHaveCount(
    0,
  );
  expect(state.changes).toEqual([RETAIL, PHARMACY]);
  expect(
    consoleIssues.some((issue) => issue.startsWith('warning: business_configuration_unsupported')),
  ).toBe(true);
});
test('manifiesto del pack equivocado falla cerrado', async ({ page }) => {
  await fixture(page, { multiple: true, mismatch: true });
  await login(page);
  await page.getByTestId('business-select').selectOption(RETAIL);
  await page.getByTestId('business-switch').click();
  await expect(page.getByRole('alert').filter({ hasText: 'no corresponde' }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Productos / Servicios', exact: true })).toHaveCount(
    0,
  );
});
test('alta de empresa crea el negocio principal una sola vez', async ({ page }) => {
  const state = await fixture(page, { withoutCompany: true });
  await login(page, '/crear-empresa');
  await page.getByTestId('business-name').fill('Empresa Nueva');
  await page.getByTestId('company-slug').fill('empresa-nueva');
  await page.getByTestId('business-vertical').selectOption('retail');
  await page.getByTestId('business-pack').selectOption('pack_retail@1');
  await page.getByTestId('company-region').selectOption('NI');
  await page.getByTestId('business-create').click();
  await expect(
    page
      .getByTestId('business-onboarding')
      .getByRole('status')
      .filter({ hasText: 'Empresa y negocio principal creados' }),
  ).toBeVisible();
  expect(state.companyPosts).toHaveLength(1);
  expect(state.businessPosts()).toBe(0);
});

test('el negocio adicional usa su endpoint sin crear otra empresa', async ({ page }) => {
  const state = await fixture(page);
  await login(page, '/app/empresa/negocios');
  await expect(page.getByRole('heading', { name: 'Negocios de la empresa' })).toBeVisible();
  await page.getByTestId('business-name').fill('Negocio adicional');
  await page.getByTestId('business-code').fill('adicional');
  await page.getByTestId('business-vertical').selectOption('retail');
  await page.getByTestId('business-pack').selectOption('pack_retail@1');
  await expect(page.getByTestId('company-region')).toHaveCount(0);
  await page.getByTestId('business-create').click();
  await expect(
    page
      .getByTestId('business-onboarding')
      .getByRole('status')
      .filter({ hasText: 'Negocio creado.' }),
  ).toBeVisible();
  expect(state.businessPosts()).toBe(1);
  expect(state.companyPosts).toEqual([]);
});

test('crear tienda exige contexto y no duplica empresa ni negocio', async ({ page }) => {
  const state = await fixture(page);
  await login(page, '/crear-tienda');
  await expect(page.getByRole('heading', { name: 'Crea tu tienda', exact: true })).toBeVisible();
  await expect(page.locator('#company-name')).toHaveCount(0);
  await expect(page.locator('#email')).toHaveCount(0);
  await page.locator('#store-name').fill('Tienda Nueva');
  await page.getByTestId('create-store-submit').click();
  await expect(page.getByRole('heading', { name: 'Publica tus primeros productos' })).toBeVisible();
  expect(state.storePosts()).toBe(1);
  expect(state.businessPosts()).toBe(0);
  expect(state.companyPosts).toEqual([]);
});

test('logout revoca la sesión capturada y abandona la vista privada', async ({ page }) => {
  await fixture(page, { multiple: true });
  await login(page);
  await page.getByTestId('business-select').selectOption(RETAIL);
  await page.getByTestId('business-switch').click();
  await expect(page.getByTestId('active-business-name')).toContainText('Negocio Retail');
  const revoked = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === '/api/v2/auth/logout' && response.status() === 200,
  );
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await revoked;
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByTestId('active-business-name')).toHaveCount(0);
  await page.goto('/app/empresa/productos');
  await expect(page).toHaveURL(/\/login/);
});
