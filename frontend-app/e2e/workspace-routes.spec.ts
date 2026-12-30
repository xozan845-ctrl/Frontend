import { test as base, expect, type Page } from '@playwright/test';
import { mockApi } from './api-mock';

// R-AR-12: la entrada canónica /app resuelve el workspace por rol.
const test = base.extend<{ apiMock: void }>({
  apiMock: [
    async ({ page }, use) => {
      await mockApi(page);
      await use();
    },
    { auto: true },
  ],
});

const login = async (page: Page, returnUrl: string, email: string) => {
  await page.goto(`/login?returnUrl=${encodeURIComponent(returnUrl)}`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('#email').fill(email);
  await page.locator('#password').fill('secreto1');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL(new RegExp(returnUrl.replace(/\//g, '\\/')), { timeout: 30_000 });
};

test('R-AR-12: /app envía al login sin sesión', async ({ page }) => {
  await page.goto('/app', { waitUntil: 'domcontentloaded' });
  await page.waitForURL(/\/login/, { timeout: 30_000 });
});

test('R-AR-12: workspace de empresa en /app/empresa', async ({ page }) => {
  await login(page, '/app/empresa/inicio', 'empresario@tienda.test');
  const welcome = page.getByTestId('company-dashboard-page');
  await expect(welcome.getByRole('heading', { name: /^Hola,/i })).toBeVisible();
  await expect(page.getByTestId('home-kpi-sales')).toContainText('C$');
  await expect(page.getByTestId('home-sales-section').locator('svg')).toBeVisible();
  await expect(page.getByTestId('home-businesses-section').locator('svg')).toBeVisible();
  await expect(page.getByTestId('home-history-section').locator('svg')).toBeVisible();
  await expect(page.getByTestId('home-collection-section').locator('svg')).toBeVisible();
  await expect(
    page.getByTestId('home-sales-section').getByTestId('home-line-chart-legend'),
  ).toContainText('Proyección');
  await expect(page.getByTestId('home-alert-inventory-out')).toBeVisible();

  await page.getByTestId('company-nav-configuracion').click();
  await expect(page.getByTestId('company-settings-page')).toBeVisible();
  await expect(welcome).toHaveCount(0);

  const home = page.getByTestId('company-nav-inicio');
  await home.click();
  await expect(welcome).toBeVisible();
  await expect(home).toHaveAttribute('aria-current', 'page');
});

test('R-UX-1: los módulos financieros y de catálogo pendientes se muestran como Pronto en empresa', async ({
  page,
}) => {
  await login(page, '/app/empresa/inicio', 'empresario@tienda.test');

  for (const testId of [
    'company-nav-facturacion',
    'company-nav-contabilidad',
    'company-nav-impuestos',
    'company-nav-cuentas',
    'company-nav-barcodes',
    'company-nav-liquidaciones',
  ]) {
    const item = page.getByTestId(testId);
    await expect(item).toBeVisible();
    await expect(item).toHaveAttribute('aria-disabled', 'true');
    await expect(item).toContainText('Pronto');
    await expect(page.locator(`a[data-testid="${testId}"]`)).toHaveCount(0);
  }
});

test('R-UX-1: los módulos pendientes se muestran como Pronto en tienda', async ({ page }) => {
  await login(page, '/app/tienda/inicio', 'vendedor@tienda.test');

  for (const testId of [
    'vendor-nav-facturacion',
    'vendor-nav-cuentas',
    'vendor-nav-codigos',
    'vendor-nav-liquidaciones',
  ]) {
    const item = page.getByTestId(testId);
    await expect(item).toBeVisible();
    await expect(item).toHaveAttribute('aria-disabled', 'true');
    await expect(item).toContainText('Pronto');
    await expect(page.locator(`a[data-testid="${testId}"]`)).toHaveCount(0);
  }
});

test('R-AR-22: el personal entra al negocio con sus módulos delegados', async ({ page }) => {
  await login(page, '/app/empresa/inicio', 'personal@tienda.test');

  await expect(page.getByTestId('company-dashboard-page')).toBeVisible();
  await expect(page.getByTestId('company-nav-ventas')).toBeVisible();
  await expect(page.getByTestId('company-nav-productos')).toBeVisible();
  await expect(page.getByTestId('company-nav-configuracion')).toHaveCount(0);
  await expect(page.getByTestId('company-nav-negocios')).toHaveCount(0);
  await expect(page.getByTestId('company-nav-personal')).toHaveCount(0);
});

test('R-AR-12: workspace de tienda en /app/tienda', async ({ page }) => {
  await login(page, '/app/tienda/inicio', 'vendedor@tienda.test');
  await expect(page.getByTestId('dashboard-page')).toBeVisible();
});

test('R-AR-12: workspace de plataforma en /app/admin', async ({ page }) => {
  await login(page, '/app/admin/inventario', 'admin@tienda.test');
  await expect(page.getByTestId('admin-inventory-page')).toBeVisible();
});

test('R-AR-12: workspace de logística en /app/logistica', async ({ page }) => {
  await login(page, '/app/logistica/dashboard', 'empresario-logistica@tienda.test');
  await expect(page.getByTestId('logistica-dashboard')).toBeVisible();
});

test('R-AR-12: facturación vive dentro de tienda', async ({ page }) => {
  await login(page, '/app/tienda/facturacion/nueva', 'vendedor@tienda.test');
  await expect(page.getByTestId('billing-new-invoice-page')).toBeVisible();
});

test('R-AR-12: facturación de empresa en /app/empresa/facturacion', async ({ page }) => {
  await login(page, '/app/empresa/facturacion/facturas', 'empresario@tienda.test');
  await expect(page.getByTestId('billing-invoices-page')).toBeVisible();
  await expect(page.getByTestId('billing-invoice-row')).toHaveCount(1);
  await expect(page.getByTestId('billing-invoice-row')).toContainText('María López');
});

test('R-AR-12: configuración fiscal de empresa en /app/empresa/facturacion/electronica', async ({
  page,
}) => {
  await login(page, '/app/empresa/facturacion/facturas', 'empresario@tienda.test');
  await page.getByTestId('billing-fiscal-config-link').click();
  await expect(page.getByTestId('billing-fiscal-config-page')).toBeVisible();
  await expect(page.getByTestId('fiscal-config-certification')).toContainText('No aplica');

  await page.getByTestId('fiscal-config-einvoicing').check();
  await page.getByTestId('fiscal-config-save').click();
  await expect(page.getByTestId('fiscal-config-einvoicing')).toBeChecked();
});

test('R-AR-12: descarga del PDF del comprobante', async ({ page }) => {
  await login(page, '/app/empresa/facturacion/facturas/inv-1', 'empresario@tienda.test');
  const download = page.waitForEvent('download');
  await page.getByTestId('billing-download-invoice').click();
  await expect(await download).toBeTruthy();
});

test('R-AR-12: impuestos de empresa en /app/empresa/impuestos', async ({ page }) => {
  await login(page, '/app/empresa/impuestos', 'empresario@tienda.test');
  await expect(page.getByTestId('company-taxes-page')).toBeVisible();
  await expect(page.getByTestId('tax-jurisdiction-row')).toHaveCount(1);
  await expect(page.getByTestId('tax-jurisdiction-row')).toContainText('Nicaragua');

  await page.getByTestId('tax-tab-tasas').click();
  await expect(page.getByTestId('tax-rate-row')).toHaveCount(1);

  await page.getByTestId('tax-tab-declaraciones').click();
  await expect(page.getByTestId('tax-declaration-row')).toHaveCount(1);
  await page.getByTestId('tax-pay-decl-1').click();
  await expect(page.getByTestId('tax-declaration-row')).toContainText('pagada');
});

test('R-AR-12: contabilidad de empresa en /app/empresa/contabilidad', async ({ page }) => {
  await login(page, '/app/empresa/contabilidad', 'empresario@tienda.test');
  await expect(page.getByTestId('company-accounting-page')).toBeVisible();
  await expect(page.getByTestId('accounting-account-row')).toHaveCount(2);

  await page.getByTestId('accounting-tab-asientos').click();
  await expect(page.getByTestId('accounting-journal-row')).toHaveCount(1);

  await page.getByTestId('accounting-tab-libro').click();
  await expect(page.getByTestId('ledger-movement-row')).toHaveCount(1);

  await page.getByTestId('accounting-tab-proyecciones').click();
  await expect(page.getByTestId('accounting-kpi-gmv')).toContainText('C$');
  await expect(page.getByTestId('accounting-projection-row')).toHaveCount(1);
});

test('R-AR-12: analítica de empresa en /app/empresa/estadisticas', async ({ page }) => {
  await login(page, '/app/empresa/estadisticas', 'empresario@tienda.test');
  await expect(page.getByTestId('company-analytics-page')).toBeVisible();
  await expect(page.getByTestId('analytics-kpi-sales')).toContainText('C$');
  await expect(page.getByTestId('analytics-business-row')).toHaveCount(1);
  await expect(page.getByTestId('analytics-evolution-row')).toHaveCount(1);
  await expect(page.getByTestId('analytics-settlement-row')).toHaveCount(1);
  await expect(page.getByTestId('analytics-report-row')).toHaveCount(1);
});

test('R-AR-12: las rutas antiguas ya no existen', async ({ page }) => {
  await page.goto('/vendedor/pedidos', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('404 - Página no encontrada')).toBeVisible({
    timeout: 30_000,
  });
});
