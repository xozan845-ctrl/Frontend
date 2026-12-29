import { test as base, expect, type Page } from '@playwright/test';
import { mockApi } from './api-mock';

// Panel del vendedor (ADR-20): vive bajo `/app/tienda/*`; en el entorno `e2e` la
// cartera, el catálogo y los pedidos salen de los fixtures de `api-mock.ts`.
const login = async (page: Page, returnUrl: string, email = 'vendedor@tienda.test') => {
  await page.goto(`/login?returnUrl=${encodeURIComponent(returnUrl)}`, {
    waitUntil: 'domcontentloaded',
  });
  // Convención E2E (R-E-12): `vendedor@…` entra con rol vendedor y
  // `empresario@…` con rol empresario.
  await page.locator('#email').fill(email);
  await page.locator('#password').fill('secreto1');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL(new RegExp(returnUrl.replace(/\//g, '\\/')), { timeout: 30_000 });
};

// R-E-9: cero errores o warnings de consola durante el flujo. El fixture es
// `auto`, así que aplica a todas las pruebas y falla ante cualquier warning.
// `apiMock` (también `auto`) instala los fixtures del API antes de navegar.
const test = base.extend<{ consoleIssues: string[]; apiMock: void }>({
  apiMock: [
    async ({ page }, use) => {
      await mockApi(page);
      await use();
    },
    { auto: true },
  ],
  consoleIssues: [
    async ({ page }, use) => {
      const issues: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error' || msg.type() === 'warning') {
          issues.push(`${msg.type()}: ${msg.text()}`);
        }
      });
      page.on('pageerror', (err) => issues.push(`pageerror: ${err.message}`));

      await use(issues);

      expect(issues, `Problemas de consola (R-E-9):\n${issues.join('\n')}`).toEqual([]);
    },
    { auto: true },
  ],
});

// R-E-18: el vendedor registra un pedido completo desde el POS y lo ve al
// instante en "Pedidos recientes" (cliente de la cartera + 2 productos con
// stepper de cantidad).
test('R-E-18: el vendedor crea un pedido y lo ve en recientes', async ({ page }) => {
  await login(page, '/app/tienda/ventas/nuevo');
  await expect(page.getByTestId('new-order-page')).toBeVisible();

  // Cliente de la cartera del fixture.
  await page.getByTestId('client-option-vc-1').click();
  await expect(page.getByTestId('selected-client')).toContainText('Carla López');

  // Dos productos en stock (el sexto producto del fixture está agotado).
  const addButtons = page.locator('[data-testid="add-product"]');
  await addButtons.nth(0).click();
  await addButtons.nth(1).click();
  await expect(page.locator('[data-testid^="draft-line-"]')).toHaveCount(2);

  // Stepper: sube la cantidad de la primera línea.
  const firstLine = page.locator('[data-testid^="draft-line-"]').first();
  await firstLine.getByTestId('stepper-plus').click();
  await expect(firstLine.getByTestId('stepper-value')).toHaveText('2');

  // Registro del pedido (el fixture devuelve PED-000126 como siguiente id).
  await page.getByTestId('submit-order').click();

  await expect(page.getByTestId('order-link-PED-000126')).toBeVisible();
  await expect(page.locator('[data-testid="recent-order-row"]').first()).toContainText(
    'Carla López',
  );
});

// R-E-19: la lista de pedidos filtra por estado con conteo y el detalle del
// pedido seleccionado carga con sus líneas.
test('R-E-19: la lista de pedidos filtra por estado y el detalle carga', async ({ page }) => {
  await login(page, '/app/tienda/pedidos');
  await expect(page.getByTestId('orders-page')).toBeVisible();

  // Lista completa del fixture (4 pedidos demo).
  await expect(page.locator('[data-testid="recent-order-row"]')).toHaveCount(4);

  // Filtro por estado con conteo.
  await page.getByTestId('filter-pendiente').click();
  await expect(page.locator('[data-testid="recent-order-row"]')).toHaveCount(1);
  await expect(page.getByTestId('count-pendiente')).toHaveText('(1)');
  await expect(page.locator('[data-testid="recent-order-row"]').first()).toContainText(
    'Estética Bella',
  );

  // Detalle del pedido pendiente con sus dos líneas.
  await page.getByTestId('order-link-PED-000123').click();
  await expect(page).toHaveURL(/\/app\/tienda\/pedidos\/PED-000123/);
  await expect(page.getByRole('heading', { name: 'Pedido PED-000123' })).toBeVisible();
  await expect(page.locator('[data-testid="detail-line"]')).toHaveCount(2);
});

// R-E-21: la landing decide el recorrido; la raíz del motor solo resuelve el
// deep link y el header público no mezcla módulos internos.
test('R-E-21: la portada separa el onboarding de los módulos internos', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForURL(/\/login/, { timeout: 30_000 });

  await expect(page.getByTestId('header-vendor-link')).toHaveCount(0);
  await expect(page.getByTestId('header-billing-link')).toHaveCount(0);
  await expect(page.getByTestId('header-logistica-link')).toHaveCount(0);

  await page.goto('/?vertical=retail&pack=pack_retail&intent=create', {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForURL(/\/crear-empresa/, { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Cuenta de empresario' })).toBeVisible();
});

// R-E-22: un empresario sin empresa la crea desde el panel y ve su ficha
// (ADR-27). El mock de auth distingue `empresario@…` (R-E-12).
test('R-E-22: el empresario crea su empresa desde el workspace', async ({ page }) => {
  await login(page, '/app/empresa/configuracion', 'empresario-nuevo@tienda.test');

  await expect(page.getByTestId('create-company-form')).toBeVisible();
  await page.getByTestId('company-name').fill('Mi Empresa');
  await page.getByTestId('company-mode').selectOption('hibrida');
  await page.getByTestId('create-company-submit').click();

  await expect(page.getByTestId('company-card')).toBeVisible();
  await expect(page.getByTestId('company-card')).toContainText('Mi Empresa');
  await expect(page.getByTestId('company-logistics-mode')).toContainText('Híbrida');
});

// R-E-37: un vendedor puede crear un tenant logístico independiente; después
// del alta, `/app/logistica/**` queda asociado a ese tenant y no a la tienda.
test('R-E-37: el vendedor crea su empresa logística independiente', async ({ page }) => {
  await login(page, '/app/logistica/crear');

  await expect(page.getByTestId('logistics-company-onboarding')).toBeVisible();
  await page.getByTestId('logistics-company-name').fill('Rutas del Pacífico');
  await page.getByTestId('logistics-company-slug').fill('rutas-del-pacifico');
  await page.getByTestId('create-logistics-company').click();

  await expect(page).toHaveURL(/\/app\/logistica\/dashboard/);
  await expect(page.getByTestId('logistica-dashboard')).toBeVisible();
});

// R-E-23: el vendedor consulta sus ofertas y ajusta el precio de reventa
// (ADR-29). El mock devuelve la página real de `PaginaOfertasResponseDto`.
test('R-E-23: el vendedor ajusta el precio de reventa', async ({ page }) => {
  await login(page, '/app/tienda/productos');

  await expect(page.getByTestId('vendor-products-page')).toBeVisible();
  await expect(page.locator('[data-testid="offer-row"]')).toHaveCount(2);
  await expect(page.getByTestId('offers-page-indicator')).toContainText('Página 1 de 1');

  await expect(page.getByTestId('participation-explainer')).toBeVisible();
  await expect(page.getByTestId('participation-explainer')).toContainText(
    '¿Cómo se reparte una venta?',
  );
  await expect(page.getByTestId('participation-example-table')).toContainText('1,010.50');
  await expect(page.getByTestId('participation-example-table')).toContainText('121.50');

  const firstRow = page.locator('[data-testid="offer-row"]').first();
  await expect(firstRow).toContainText('KPBM Shampoo Keratina');
  await expect(firstRow.getByTestId('offer-sale-price')).toContainText('207.00');
  await expect(firstRow.getByTestId('offer-participation-mode')).toContainText('Automático');

  await firstRow.getByTestId('offer-sale-price-input').fill('225.00');
  await firstRow.getByTestId('offer-participation-input').fill('14');
  await page.getByTestId('save-offer-of-1').click();

  await expect(firstRow.getByTestId('offer-sale-price')).toContainText('225.00');
  await expect(firstRow.getByTestId('offer-participation-mode')).toContainText('Manual');
  await expect(firstRow.getByTestId('offer-participation-input')).toHaveValue('14');
});

// R-E-24: el vendedor consulta la ficha de su tienda (`GET /vendedores/me/tienda`,
// ADR-31) y desde ahí accede a la tienda pública.
test('R-E-24: el vendedor consulta la ficha de su tienda', async ({ page }) => {
  await login(page, '/app/tienda/tienda');

  await expect(page.getByTestId('vendor-store-page')).toBeVisible();
  await expect(page.getByTestId('store-name')).toContainText('Tienda Demo');
  await expect(page.getByTestId('store-description')).toContainText('Storefront de demostración');

  await expect(page.getByTestId('store-public-link')).toHaveAttribute(
    'href',
    '/tienda/tienda-demo/shop',
  );
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`El diálogo de producto tiene fondo opaco en tema ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await login(page, '/app/empresa/productos', 'empresario@tienda.test');
    await page.getByTestId('new-product').click();
    const dialog = page.getByTestId('company-product-dialog');
    await expect(dialog).toBeVisible();
    // Chromium serializa los colores sRGB con transparencia como rgba().
    await expect(dialog).toHaveCSS('background-color', /^rgb\(/);
  });
}

// R-E-26: el empresario consulta el catálogo maestro y crea un producto desde
// su workspace de empresa (`GET/POST /catalog/productos`, ADR-32/53).
test('R-E-26: el empresario crea un producto en el catálogo', async ({ page }) => {
  await login(page, '/app/empresa/productos', 'empresario@tienda.test');

  await expect(page.getByTestId('company-products-page')).toBeVisible();
  await expect(page.locator('[data-testid="catalog-row"]')).toHaveCount(6);

  await page.getByTestId('new-product').click();
  await expect(page.getByTestId('company-product-modal')).toBeVisible();
  await page.getByTestId('product-modal-name').fill('Producto Nuevo');
  await page.getByTestId('product-modal-code').fill('SKU-NUEVO-01');
  await page.getByTestId('product-modal-category').fill('Demo');
  await page.getByTestId('product-modal-price').fill('250.00');
  await page.getByTestId('product-modal-cost').fill('150.00');
  await page.getByTestId('product-modal-stock').fill('7');
  await page.getByTestId('product-modal-min-stock').fill('2');
  await page.getByTestId('save-product-modal').click();

  await expect(page.locator('[data-testid="catalog-row"]')).toHaveCount(7);
  await expect(
    page.locator('[data-testid="catalog-row"]').filter({ hasText: 'Producto Nuevo' }),
  ).toHaveCount(1);

  // R-PS-01: costo y stock mínimo vuelven del backend al reconstruir la vista.
  await page.getByTestId('company-nav-inicio').click();
  await page.getByTestId('company-nav-productos').click();
  const persisted = page
    .locator('[data-testid="catalog-row"]')
    .filter({ hasText: 'Producto Nuevo' });
  await expect(persisted).toHaveCount(1);
  await expect(persisted).toContainText('C$150.00');
});

// R-E-41: las pestañas y KPIs del catálogo reflejan el estado del inventario
// (ADR-55).
test('R-E-41: el empresario navega las pestañas del catálogo', async ({ page }) => {
  await login(page, '/app/empresa/productos', 'empresario@tienda.test');

  await expect(page.getByTestId('kpi-active-products')).toContainText('6');
  await expect(page.getByTestId('kpi-active-services')).toContainText('0');

  await page.getByTestId('raw-material-tab').click();
  await expect(page.getByTestId('catalog-table-empty')).toContainText('Sin materia prima aún');

  await page.getByTestId('services-tab').click();
  await expect(page.getByTestId('catalog-table-empty')).toContainText('Aún no hay servicios');
});

// R-E-40: el empresario administra servicios desde "Productos / Servicios"
// (ADR-52/55, R-PS-02): alta, recarga desde el backend, edición y baja.
test('R-E-40: el empresario administra servicios de la empresa', async ({ page }) => {
  await login(page, '/app/empresa/productos', 'empresario@tienda.test');

  await page.getByTestId('services-tab').click();
  await expect(page.getByTestId('catalog-table-empty')).toContainText('Aún no hay servicios');

  await page.getByTestId('new-product').click();
  await expect(page.getByTestId('company-product-modal')).toBeVisible();
  await page.getByTestId('product-modal-name').fill('Mantenimiento preventivo');
  await page.getByTestId('product-modal-code').fill('SRV-001');
  await page.getByTestId('product-modal-category').fill('Soporte');
  await page.getByTestId('product-modal-price').fill('1500.00');
  await page.getByTestId('product-modal-cost').fill('500.00');
  await page.getByTestId('product-modal-duration').fill('90');
  await page.getByTestId('save-product-modal').click();

  await expect(page.locator('[data-testid="catalog-row"]')).toHaveCount(1);
  await expect(page.locator('[data-testid="catalog-row"]').first()).toContainText(
    'Mantenimiento preventivo',
  );

  // R-PS-02: el servicio debe sobrevivir a reconstruir la vista y volver del GET.
  await page.getByTestId('company-nav-inicio').click();
  await page.getByTestId('company-nav-productos').click();
  await page.getByTestId('services-tab').click();
  await expect(page.locator('[data-testid="catalog-row"]')).toHaveCount(1);
  await expect(page.locator('[data-testid="catalog-row"]').first()).toContainText(
    'Mantenimiento preventivo',
  );

  await page.locator('[data-testid^="edit-row-"]').first().click();
  await page.getByTestId('product-modal-name').fill('Mantenimiento express');
  await page.getByTestId('save-product-modal').click();
  await expect(page.locator('[data-testid="catalog-row"]').first()).toContainText(
    'Mantenimiento express',
  );

  await page.locator('[data-testid^="delete-row-"]').first().click();
  await expect(page.getByTestId('service-delete-dialog')).toBeVisible();
  await page.getByTestId('confirm-delete-service').click();
  await expect(page.getByTestId('catalog-table-empty')).toContainText('Aún no hay servicios');
});

// R-E-38: el empresario consulta y opera las ventas consolidadas de su empresa
// (`GET /orders/app/empresa` + `/app/empresarios/me/ventas`, ADR-45/ADR-54).
test('R-E-38: el empresario consulta las ventas de la empresa', async ({ page }) => {
  await login(page, '/app/empresa/ventas', 'empresario@tienda.test');

  await expect(page.getByTestId('company-sales-page')).toBeVisible();
  await expect(page.locator('[data-testid="company-sales-row"]')).toHaveCount(1);
  await expect(page.getByTestId('company-sales-kpi-month')).toContainText('C$2,300.00');
  await expect(page.getByTestId('company-sales-kpi-count')).toContainText('1');
  await expect(page.getByTestId('company-sales-row')).toContainText('Tienda Demo');

  await page.getByTestId('company-sales-period-today').click();
  await expect(page.locator('[data-testid="company-sales-row"]')).toHaveCount(1);
  await page.getByTestId('company-sales-period-month').click();
  await expect(page.locator('[data-testid="company-sales-row"]')).toHaveCount(1);

  await page.getByTestId('company-sales-new').click();
  await expect(page.getByTestId('company-new-sale-dialog')).toBeVisible();
  await expect(page.getByTestId('new-sale-step-1')).toBeVisible();
  await page.getByTestId('close-company-new-sale').click();
  await expect(page.getByTestId('company-new-sale-dialog')).toBeHidden();

  await page.getByTestId('company-sales-quick').click();
  await expect(page.getByTestId('company-quick-sale-dialog')).toBeVisible();
  await expect(page.getByTestId('quick-sale-scan')).toBeVisible();
  await page.getByTestId('close-company-quick-sale').click();
  await expect(page.getByTestId('company-quick-sale-dialog')).toBeHidden();
});

// R-PS-17: el empresario registra una venta real con `POST /orders/empresa`.
test('R-PS-17: el empresario registra una venta de empresa', async ({ page }) => {
  await login(page, '/app/empresa/ventas', 'empresario@tienda.test');
  await expect(page.getByTestId('company-sales-page')).toBeVisible();
  await expect(page.locator('[data-testid="company-sales-row"]')).toHaveCount(1);
  const before = await page.locator('[data-testid="company-sales-row"]').count();

  await page.getByTestId('company-sales-quick').click();
  await expect(page.getByTestId('company-quick-sale-dialog')).toBeVisible();
  await page.getByTestId('quick-sale-scan').fill('SKU-AUD-01');
  await page.getByTestId('quick-sale-scan').press('Enter');
  await expect(page.getByTestId('quick-sale-line')).toHaveCount(1);
  await page.getByTestId('quick-sale-submit').click();

  await expect(page.getByTestId('company-quick-sale-dialog')).toBeHidden();
  await expect(page.locator('[data-testid="company-sales-row"]')).toHaveCount(before + 1);
});

// R-PS-18: el vendedor administra inventario y ofertas de su tienda.
test('R-PS-18: el vendedor publica y ajusta ofertas', async ({ page }) => {
  await login(page, '/app/tienda/inventario', 'vendedor@tienda.test');
  await expect(page.getByTestId('store-inventory-page')).toBeVisible();
  await expect(page.getByTestId('store-inventory-kpi-offers')).not.toHaveText('0');
  const before = await page.getByTestId('store-inventory-row').count();

  await page.getByTestId('store-inventory-product').selectOption({ index: 1 });
  await page.getByTestId('store-inventory-publish').click();
  await expect(page.getByTestId('store-inventory-row')).toHaveCount(before + 1);

  const firstRow = page.getByTestId('store-inventory-row').first();
  await firstRow.locator('input[type="number"]').fill('25');
  await firstRow.locator('input[type="number"]').dispatchEvent('change');
  await firstRow.locator('button').click();
  await expect(page.getByTestId('store-inventory-kpi-offers')).toContainText(String(before + 1));
});

// R-PS-19: el vendedor ajusta el slug y el contenido de su tienda.
test('R-PS-19: el vendedor ajusta el contenido de su tienda', async ({ page }) => {
  await login(page, '/app/tienda/ajustes', 'vendedor@tienda.test');
  await expect(page.getByTestId('store-settings-page')).toBeVisible();

  await page.getByTestId('store-settings-slug').fill('tienda-renovada');
  await page.getByTestId('store-settings-save-slug').click();
  await expect(page.getByTestId('store-settings-slug')).toHaveValue('tienda-renovada');

  await page.getByTestId('store-settings-about').fill('Nueva historia de la tienda');
  await expect(page.getByTestId('store-settings-about')).toHaveValue('Nueva historia de la tienda');
  await page.getByTestId('store-settings-policy-envio').fill('Envío en 24 horas');
  await page.getByTestId('store-settings-save-content').click();
  await expect(page.getByTestId('store-settings-about')).toHaveValue('Nueva historia de la tienda');
  await expect(page.getByTestId('store-settings-policy-envio')).toHaveValue('Envío en 24 horas');

  await page.getByTestId('store-settings-add-social').click();
  await page.getByTestId('store-settings-social-red-1').selectOption('facebook');
  await page.getByTestId('store-settings-social-url-1').fill('https://facebook.com/tienda-demo');
  await page.getByTestId('store-settings-save-content').click();
  await expect(page.getByTestId('store-settings-social-url-1')).toHaveValue(
    'https://facebook.com/tienda-demo',
  );

  await page.getByTestId('store-settings-template').selectOption('boutique');
  await page.getByTestId('store-settings-hero-title').fill('Nueva colección');
  await page.getByTestId('store-settings-save-personalization').click();
  await expect(page.getByTestId('store-settings-template')).toHaveValue('boutique');
  await expect(page.getByTestId('store-settings-hero-title')).toHaveValue('Nueva colección');
});

// R-E-39: el empresario consulta las tiendas de su empresa
// (`GET /empresarios/me/tiendas`, ADR-45).
test('R-E-39: el empresario consulta las tiendas de la empresa', async ({ page }) => {
  await login(page, '/app/empresa/tiendas', 'empresario@tienda.test');

  await expect(page.getByTestId('company-stores-page')).toBeVisible();
  await expect(page.locator('[data-testid="company-store-row"]')).toHaveCount(2);
  await expect(page.getByTestId('company-store-link-tienda-demo')).toHaveAttribute(
    'href',
    '/tienda/tienda-demo/shop',
  );
  await expect(page.getByTestId('company-store-logo')).toHaveAttribute(
    'alt',
    'Logo de Tienda Demo',
  );
  await expect(page.locator('[data-testid="company-store-logo-fallback"]')).toHaveCount(1);
});

// R-E-31: el empresario consulta los envíos de su empresa
// (`GET /empresarios/me/envios`) y asigna la flota de un envío híbrido
// (`POST /app/empresarios/me/envios/:id/asignacion`, ADR-37).
test('R-E-31: el empresario asigna la flota de un envío híbrido', async ({ page }) => {
  await login(page, '/app/empresa/logistica/envios', 'empresario-logistica@tienda.test');

  await expect(page.getByTestId('envios-page')).toBeVisible();
  await expect(page.locator('[data-testid="envio-row"]')).toHaveCount(2);
  await expect(page.getByTestId('envio-provider-label-e-1')).toContainText('Sin asignar');
  await expect(page.getByTestId('envio-provider-e-1')).toBeVisible();

  await page.getByTestId('envio-provider-e-1').selectOption('empresa');
  await page.getByTestId('envio-assign-e-1').click();

  await expect(page.getByTestId('envio-provider-label-e-1')).toContainText('empresa');
});

// R-E-51: el empresario registra POD y descarga la evidencia consultando storage
// (`POST /envios/:id/prueba-entrega`, `GET /storage/objetos/:id/descarga`, ADR-108).
test('R-E-51: el empresario registra POD y descarga la evidencia', async ({ page }) => {
  await login(page, '/app/empresa/logistica/prueba-entrega', 'empresario-logistica@tienda.test');

  await expect(page.getByTestId('pod-shipment-select')).toBeVisible();
  await page.getByTestId('pod-shipment-select').selectOption('e-1');
  await page.getByTestId('pod-receptor').fill('Ana Pérez');
  await page.getByTestId('pod-notes').fill('Entregado en portería');
  await page.locator('#pod-photo').setInputFiles({
    name: 'foto.png',
    mimeType: 'image/png',
    buffer: Buffer.from('foto'),
  });
  await page.getByTestId('pod-submit').click();

  await expect(page.getByTestId('pod-registered')).toBeVisible();
  await expect(page.getByTestId('pod-registered-row-e-1')).toContainText('Ana Pérez');
  await page.getByTestId('pod-download-photo-e-1').click();
  await expect(page.getByTestId('pod-download-link')).toHaveAttribute(
    'href',
    'https://minio.test/t-empresa-demo/objeto-1',
  );
});

// R-E-50: el empresario filtra y pagina envíos con query params del backend
// (`GET /empresarios/me/envios?estado=&limite=`, ADR-107).
test('R-E-50: el empresario filtra envios con parametros del backend', async ({ page }) => {
  await login(page, '/app/empresa/logistica/envios', 'empresario-logistica@tienda.test');

  await expect(page.getByTestId('envios-page')).toBeVisible();
  await expect(page.locator('[data-testid="envio-row"]')).toHaveCount(2);

  await page.getByTestId('envios-page-size').selectOption('10');
  const requestFiltrado = page.waitForRequest(
    (request) =>
      request.url().includes('/empresarios/me/envios') &&
      request.url().includes('limite=10') &&
      request.url().includes('estado=en_preparacion'),
  );
  await page.getByTestId('envios-status-filter').selectOption('en_preparacion');
  await requestFiltrado;
  await expect(page.locator('[data-testid="envio-row"]')).toHaveCount(1);
  await expect(page.getByTestId('envios-table')).toContainText('BGH-ABC123-DEF456');
});

// R-E-33: el empresario consulta las rutas de campo, completa una parada y
// cambia el estado de la ruta (`GET/PATCH /field/rutas`, ADR-39).
test('R-E-33: el empresario opera las rutas de campo', async ({ page }) => {
  await login(page, '/app/empresa/logistica/rutas', 'empresario-logistica@tienda.test');

  await expect(page.getByTestId('rutas-page')).toBeVisible();
  await expect(page.locator('[data-testid="ruta-row"]')).toHaveCount(1);
  await expect(page.getByTestId('ruta-detail')).toBeVisible();
  await expect(page.locator('[data-testid="parada-row"]')).toHaveCount(2);
  await expect(page.getByTestId('parada-status-parada-1')).toContainText('Pendiente');

  await page.getByTestId('parada-toggle-parada-1').click();
  await expect(page.getByTestId('parada-status-parada-1')).toContainText('Completada');

  await page.getByTestId('ruta-target-status').selectOption('en_curso');
  await page.getByTestId('ruta-save-status').click();
  await expect(page.getByTestId('ruta-status-ruta-1')).toContainText('En curso');

  await page.getByTestId('rutas-new').click();
  await page.getByTestId('ruta-new-name').fill('Ruta Nueva');
  await page.getByTestId('ruta-new-description').fill('Reparto zona sur');
  await page.getByTestId('ruta-create-submit').click();
  await expect(page.locator('[data-testid="ruta-row"]')).toHaveCount(2);
  await expect(page.getByTestId('ruta-detail')).toContainText('Ruta Nueva');

  await page.getByTestId('parada-new-toggle').click();
  await page.getByTestId('parada-new-name').fill('Cliente Nuevo');
  await page.getByTestId('parada-new-address').fill('Calle 2');
  await page.getByTestId('parada-add-submit').click();
  await expect(page.locator('[data-testid="parada-row"]')).toHaveCount(1);
  await expect(page.getByTestId('ruta-detail')).toContainText('Cliente Nuevo');
});

// R-E-48: el empresario edita, asigna y elimina una ruta de campo
// (`PATCH/DELETE/POST asignar /field/rutas`, ADR-105).
test('R-E-48: el empresario edita, asigna y elimina una ruta', async ({ page }) => {
  await login(page, '/app/empresa/logistica/rutas', 'empresario-logistica@tienda.test');

  await expect(page.getByTestId('rutas-page')).toBeVisible();
  await expect(page.getByTestId('ruta-detail')).toBeVisible();

  await page.getByTestId('ruta-edit-name').fill('Ruta Centro Renovada');
  await page.getByTestId('ruta-edit-save').click();
  await expect(page.getByTestId('ruta-detail')).toContainText('Ruta Centro Renovada');

  await page.getByTestId('ruta-assign-personal').fill('personal-1, personal-2');
  await page.getByTestId('ruta-assign-vehicle').fill('vehiculo-2');
  await page.getByTestId('ruta-assign-save').click();
  await expect(page.getByTestId('ruta-detail')).toContainText('2 persona(s)');
  await expect(page.getByTestId('ruta-detail')).toContainText('vehículo asignado');

  await page.getByTestId('parada-new-toggle').click();
  await page.getByTestId('parada-new-name').fill('Punto Logístico');
  await page.getByTestId('parada-new-envio').fill('00000000-0000-4000-8000-000000000001');
  await page.getByTestId('parada-new-receptor').fill('Ana Pérez');
  await page.getByTestId('parada-new-pod-notas').fill('Recibido en bodega');
  await page.getByTestId('parada-add-submit').click();
  await expect(page.locator('[data-testid="parada-row"]')).toHaveCount(3);

  await page.getByTestId('ruta-delete').click();
  await expect(page.getByTestId('rutas-empty')).toBeVisible();
});

// R-E-34: el empresario consulta el personal de campo, su disponibilidad y su
// ubicación reportada (`GET /field/personal`, ADR-40).
test('R-E-34: el empresario consulta el personal de reparto', async ({ page }) => {
  await login(page, '/app/empresa/logistica/repartidores', 'empresario-logistica@tienda.test');

  await expect(page.getByTestId('personal-page')).toBeVisible();
  await expect(page.locator('[data-testid="personal-row"]')).toHaveCount(2);
  await expect(page.getByTestId('personal-detail')).toBeVisible();
  await expect(page.getByTestId('personal-detail')).toContainText('Ana Pérez');

  await page.getByTestId('personal-status-filter').selectOption('descansando');
  await expect(page.locator('[data-testid="personal-row"]')).toHaveCount(1);
  await page.getByTestId('personal-select-personal-2').click();
  await expect(page.getByTestId('personal-detail')).toContainText('Luis Méndez');

  await page.getByTestId('personal-status-filter').selectOption('');
  await page.getByTestId('personal-new').click();
  await page.getByTestId('personal-new-name').fill('Carla');
  await page.getByTestId('personal-new-lastname').fill('Ruiz');
  await page.getByTestId('personal-new-cargo').selectOption('auxiliar');
  await page.getByTestId('personal-create-submit').click();
  await expect(page.getByTestId('personal-detail')).toContainText('Carla Ruiz');
  await expect(page.locator('[data-testid="personal-row"]')).toHaveCount(3);
});

// R-E-47: el empresario edita y elimina personal de reparto
// (`PATCH/DELETE /field/personal/:id`, ADR-104).
test('R-E-47: el empresario edita y elimina personal de reparto', async ({ page }) => {
  await login(page, '/app/empresa/logistica/repartidores', 'empresario-logistica@tienda.test');

  await expect(page.getByTestId('personal-page')).toBeVisible();
  await expect(page.locator('[data-testid="personal-row"]')).toHaveCount(2);
  await expect(page.getByTestId('personal-edit-name')).toHaveValue('Ana');

  await page.getByTestId('personal-edit-name').fill('Ana Actualizada');
  await page.getByTestId('personal-edit-status').selectOption('activo');
  await page.getByTestId('personal-edit-save').click();
  await expect(page.getByTestId('personal-detail')).toContainText('Ana Actualizada');
  await expect(page.getByTestId('personal-detail-status-personal-1')).toContainText('Activo');

  await page.getByTestId('personal-select-personal-2').click();
  await expect(page.getByTestId('personal-detail')).toContainText('Luis Méndez');
  await page.getByTestId('personal-delete').click();
  await expect(page.locator('[data-testid="personal-row"]')).toHaveCount(1);
  await expect(page.getByTestId('personal-detail')).toContainText('Ana Actualizada');
});

// R-E-35: el empresario consulta las incidencias de campo y actualiza su
// estado y resolución (`GET/PATCH /field/incidencias`, ADR-41).
test('R-E-35: el empresario gestiona una incidencia de campo', async ({ page }) => {
  await login(page, '/app/empresa/logistica/incidencias', 'empresario-logistica@tienda.test');

  await expect(page.getByTestId('incidencias-page')).toBeVisible();
  await expect(page.locator('[data-testid="incidencia-row"]')).toHaveCount(2);
  await expect(page.getByTestId('incidencia-detail')).toContainText('Llanta pinchada');

  await page.getByTestId('incidencias-status-filter').selectOption('abierta');
  await expect(page.locator('[data-testid="incidencia-row"]')).toHaveCount(1);

  await page.getByTestId('incidencia-target-status').selectOption('en_progreso');
  await page.getByTestId('incidencia-resolution').fill('En taller');
  await page.getByTestId('incidencia-save').click();
  await expect(page.getByTestId('incidencia-detail-status-incidencia-1')).toContainText(
    'En progreso',
  );

  await page.getByTestId('incidencias-new').click();
  await page.getByTestId('incidencia-new-type').selectOption('clima');
  await page.getByTestId('incidencia-new-description').fill('Ráfaga de viento en la ruta');
  await page.getByTestId('incidencia-create-submit').click();
  await expect(page.getByTestId('incidencia-detail')).toContainText('Ráfaga de viento');
});

// R-E-49: el empresario reporta una incidencia con referencias y las actualiza
// (`POST/PATCH /field/incidencias`, ADR-106).
test('R-E-49: el empresario gestiona referencias de una incidencia', async ({ page }) => {
  await login(page, '/app/empresa/logistica/incidencias', 'empresario-logistica@tienda.test');

  await expect(page.getByTestId('incidencias-page')).toBeVisible();
  await page.getByTestId('incidencias-new').click();
  await page.getByTestId('incidencia-new-type').selectOption('accidente');
  await page.getByTestId('incidencia-new-description').fill('Colisión leve en ruta');
  await page.getByTestId('incidencia-new-personal').fill('personal-2');
  await page.getByTestId('incidencia-new-vehicle').fill('vehiculo-2');
  await page.getByTestId('incidencia-new-route').fill('ruta-2');
  await page.getByTestId('incidencia-create-submit').click();
  await expect(page.locator('[data-testid="incidencia-row"]')).toHaveCount(3);
  await expect(page.getByTestId('incidencia-detail')).toContainText('personal-2');
  await expect(page.getByTestId('incidencia-detail')).toContainText('vehiculo-2');
  await expect(page.getByTestId('incidencia-detail')).toContainText('ruta-2');

  await page.getByTestId('incidencia-personal').fill('personal-9');
  await page.getByTestId('incidencia-vehicle').fill('');
  await page.getByTestId('incidencia-save').click();
  await expect(page.getByTestId('incidencia-detail')).toContainText('personal-9');
});

// R-E-42: el empresario gestiona pedidos en ruta (`GET/PATCH /field/pedidos`,
// ADR-99).
test('R-E-42: el empresario opera los pedidos en ruta', async ({ page }) => {
  await login(page, '/app/empresa/logistica/pedidos', 'empresario-logistica@tienda.test');

  await expect(page.getByTestId('pedidos-page')).toBeVisible();
  await expect(page.locator('[data-testid="pedido-row"]')).toHaveCount(2);
  await expect(page.getByTestId('pedido-detail')).toContainText('Farmacia Central');

  await page.getByTestId('pedidos-status-filter').selectOption('pendiente');
  await expect(page.locator('[data-testid="pedido-row"]')).toHaveCount(1);

  await page.getByTestId('pedidos-status-filter').selectOption('');
  await page.getByTestId('pedido-select-pedido-1').click();
  await page.getByTestId('pedido-target-status').selectOption('entregado');
  await page.getByTestId('pedido-reason').fill('Recibido por portería');
  await page.getByTestId('pedido-save').click();
  await expect(page.getByTestId('pedido-detail-status-pedido-1')).toContainText('Entregado');
});

// R-E-43: el empresario consulta el mapa de clientes de campo
// (`GET /field/clientes`, ADR-100).
test('R-E-43: el empresario consulta el mapa de clientes', async ({ page }) => {
  await login(page, '/app/empresa/logistica/mapa-clientes', 'empresario-logistica@tienda.test');
  await expect(page.getByTestId('mapa-clientes-page')).toBeVisible();
  await expect(page.locator('[data-testid="cliente-row"]')).toHaveCount(2);
  await expect(page.getByTestId('clientes-total')).toContainText('2');
  await expect(page.getByTestId('clientes-geo')).toContainText('1');
  await page.getByTestId('clientes-search').fill('bodega');
  await expect(page.locator('[data-testid="cliente-row"]')).toHaveCount(1);
});

// R-E-44: el empresario consulta el reporte agregado de logística
// (`GET /logistica/reportes`, ADR-101).
test('R-E-44: el empresario consulta el reporte de logística', async ({ page }) => {
  await login(page, '/app/empresa/logistica/reportes', 'empresario-logistica@tienda.test');
  await expect(page.getByTestId('reportes-page')).toBeVisible();
  await expect(page.getByTestId('reportes-total')).toContainText('12');
  await expect(page.getByTestId('reportes-delivered')).toContainText('6');
  await expect(page.locator('[data-testid^="reporte-estado-"]')).toHaveCount(4);
});

// R-E-45: el empresario administra las zonas de cobertura logística
// (`GET/POST/PATCH/DELETE /logistica/zonas`, ADR-102).
test('R-E-45: el empresario administra las zonas de cobertura', async ({ page }) => {
  await login(page, '/app/empresa/logistica/zonas', 'empresario-logistica@tienda.test');

  await expect(page.getByTestId('zonas-page')).toBeVisible();
  await expect(page.locator('[data-testid="zona-row"]')).toHaveCount(2);
  await expect(page.getByTestId('zonas-total')).toContainText('2');
  await expect(page.getByTestId('zonas-active')).toContainText('1');
  await expect(page.getByTestId('zonas-inactive')).toContainText('1');

  await page.getByTestId('zona-create-nombre').fill('Zona Sur');
  await page.getByTestId('zona-create-codigo').fill('sur-1');
  await page.getByTestId('zona-create-color').fill('#f59e0b');
  await page.getByTestId('zona-create-submit').click();
  await expect(page.locator('[data-testid="zona-row"]')).toHaveCount(3);
  await expect(page.getByTestId('zonas-total')).toContainText('3');
  await expect(page.getByTestId('zona-detail-title')).toContainText('Zona Sur');

  await page.getByTestId('zonas-search').fill('norte');
  await expect(page.locator('[data-testid="zona-row"]')).toHaveCount(1);
  await page.getByTestId('zonas-search').fill('');

  await page.getByTestId('zona-toggle-zona-1').click();
  await expect(page.getByTestId('zona-status-zona-1')).toContainText('Inactiva');

  await page.getByTestId('zona-select-zona-2').click();
  await page.getByTestId('zona-edit-nombre').fill('Zona Norte Actualizada');
  await page.getByTestId('zona-save').click();
  await expect(page.getByTestId('zona-detail-title')).toContainText('Zona Norte Actualizada');

  await page.getByTestId('zona-delete').click();
  await expect(page.locator('[data-testid="zona-row"]')).toHaveCount(2);
});

// R-E-46: el empresario ajusta la configuración operativa de logística
// (`GET/PATCH /logistica/configuracion`, ADR-103).
test('R-E-46: el empresario ajusta la configuración de logística', async ({ page }) => {
  await login(page, '/app/empresa/logistica/configuracion', 'empresario-logistica@tienda.test');

  await expect(page.getByTestId('configuracion-page')).toBeVisible();
  await expect(page.getByTestId('configuracion-status')).toContainText('Configurada');
  await expect(page.getByTestId('configuracion-nombre-resumen')).toContainText('Operación Centro');
  await expect(page.getByTestId('configuracion-hora-corte')).toContainText('17:00');

  await page.getByTestId('configuracion-nombre').fill('Operación Norte');
  await page.getByTestId('configuracion-hora-corte-input').fill('18:30');
  await page.getByTestId('configuracion-contraentrega').check();
  await page.getByTestId('configuracion-save').click();

  await expect(page.getByTestId('configuracion-nombre-resumen')).toContainText('Operación Norte');
  await expect(page.getByTestId('configuracion-hora-corte')).toContainText('18:30');
  await expect(page.getByTestId('configuracion-reglas')).toContainText('2 / 2');
  await expect(page.getByTestId('configuracion-nombre')).toHaveValue('Operación Norte');
});

// R-E-36: el vendedor consulta su almacenamiento, sube un archivo prefirmado
// y elimina un objeto (ADR-42).
test('R-E-36: el vendedor sube y elimina archivos', async ({ page }) => {
  await login(page, '/app/tienda/almacenamiento');

  await expect(page.getByTestId('storage-page')).toBeVisible();
  await expect(page.getByTestId('storage-used')).toContainText('1.50 GB');
  await expect(page.locator('[data-testid="storage-object-row"]')).toHaveCount(2);

  await page.getByTestId('storage-upload-file').setInputFiles({
    name: 'nuevo.png',
    mimeType: 'image/png',
    buffer: Buffer.from('hola'),
  });
  await page.getByTestId('storage-upload-folder').fill('productos');
  await page.getByTestId('storage-upload-description').fill('Subido en E2E');
  await page.getByTestId('storage-upload-submit').click();

  await expect(page.locator('[data-testid="storage-object-row"]')).toHaveCount(3);
  await expect(page.getByTestId('storage-table')).toContainText('nuevo.png');

  await page.getByTestId('storage-delete-objeto-1').click();
  await page.getByTestId('storage-delete-confirm-objeto-1').click();
  await expect(page.locator('[data-testid="storage-object-row"]')).toHaveCount(2);
  await expect(page.getByTestId('storage-table')).not.toContainText('foto.png');
});
