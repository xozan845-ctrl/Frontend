import { test as base, expect, type Page } from '@playwright/test';
import { mockApi } from './api-mock';

const login = async (page: Page) => {
  await page.goto('/login?returnUrl=%2Fapp%2Fempresa%2Fproductos', {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('#email').fill('empresario@tienda.test');
  await page.locator('#password').fill('secreto1');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL((url) => url.pathname === '/app/empresa/productos', { timeout: 30_000 });
};

const test = base.extend<{ apiMock: void; consoleIssues: string[] }>({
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
        if (msg.type() === 'error' || msg.type() === 'warning') issues.push(msg.text());
      });
      page.on('pageerror', (error) => issues.push(error.message));
      await use(issues);
      expect(issues, issues.join('\n')).toEqual([]);
    },
    { auto: true },
  ],
});

test('R-PS-04: configuración de inventario', async ({ page }) => {
  await login(page);
  await page.getByTestId('inventory-settings').click();
  await expect(page.getByTestId('inventory-settings-modal')).toBeVisible();

  await page.getByTestId('inventory-cost-method').selectOption('fifo');
  await page.getByTestId('inventory-default-unit').fill('Caja');
  await page.getByTestId('save-inventory-settings').click();
  await expect(page.getByTestId('inventory-settings-modal')).toHaveCount(0);

  await page.getByTestId('inventory-settings').click();
  await expect(page.getByTestId('inventory-cost-method')).toHaveValue('fifo');
  await expect(page.getByTestId('inventory-default-unit')).toHaveValue('Caja');
});

test('R-PS-04: escaneo de código de barras', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: /Escanear código/ }).click();
  await expect(page.getByTestId('scan-modal')).toBeVisible();

  await page.getByTestId('scan-code').fill('SKU-AUD-01');
  await page.getByTestId('scan-submit').click();
  await expect(page.getByTestId('scan-result')).toContainText('Ultra-Comfort Wireless Headphones');
});

test('R-PS-04: combos con componentes', async ({ page }) => {
  await login(page);
  await page.getByTestId('new-combo').click();
  await expect(page.getByTestId('combo-modal')).toBeVisible();

  await page.getByTestId('combo-name').fill('Combo Audio');
  await page.getByTestId('combo-sku').fill('COMBO-AUD-01');
  await page.getByTestId('combo-price').fill('250.00');
  await page
    .getByTestId('combo-component-0')
    .selectOption({ label: 'Ultra-Comfort Wireless Headphones · SKU-AUD-01' });
  await page.getByTestId('combo-quantity-0').fill('2');
  await page.getByTestId('save-combo').click();

  await expect(page.getByTestId('combo-row')).toHaveCount(1);
  await expect(page.getByTestId('combo-row')).toContainText('Combo Audio');

  // Reconstruye la vista y confirma que el combo vuelve del GET.
  await page.getByTestId('company-nav-inicio').click();
  await page.getByTestId('company-nav-productos').click();
  await expect(page.getByTestId('combo-row')).toHaveCount(1);

  await page.locator('[data-testid^="delete-combo-"]').click();
  await expect(page.getByTestId('combo-delete-dialog')).toBeVisible();
  await page.getByTestId('confirm-delete-combo').click();
  await expect(page.getByTestId('combos-empty')).toBeVisible();
});

test('R-PS-04: promociones', async ({ page }) => {
  await login(page);
  await page.getByTestId('new-promotion').click();
  await expect(page.getByTestId('promotion-modal')).toBeVisible();

  await page.getByTestId('promotion-name').fill('Descuento de temporada');
  await page.getByTestId('promotion-type').selectOption('descuento_porcentaje');
  await page.getByTestId('promotion-discount').fill('15');
  await page.getByTestId('promotion-from').fill('2026-10-01');
  await page.getByTestId('promotion-to').fill('2026-10-31');
  await page.getByTestId('save-promotion').click();

  await expect(page.getByTestId('promotion-row')).toHaveCount(1);
  await expect(page.getByTestId('promotion-row')).toContainText('Descuento de temporada');
  await expect(page.getByTestId('promotion-row')).toContainText('15 %');

  await page.locator('[data-testid^="delete-promotion-"]').click();
  await expect(page.getByTestId('promotion-delete-dialog')).toBeVisible();
  await page.getByTestId('confirm-delete-promotion').click();
  await expect(page.getByTestId('promotions-empty')).toBeVisible();
});

test('R-PS-04: movimiento de inventario', async ({ page }) => {
  await login(page);
  await page.getByTestId('new-movement').click();
  await expect(page.getByTestId('inventory-movement-modal')).toBeVisible();

  await page.getByTestId('movement-type').selectOption('entrada');
  await page.getByTestId('movement-reason').fill('Compra de reposición');
  await page.getByTestId('movement-reference').fill('FAC-001');
  await page
    .getByTestId('movement-line-0')
    .selectOption({ label: 'Ultra-Comfort Wireless Headphones · SKU-AUD-01' });
  await page.getByTestId('movement-quantity-0').fill('4');
  await page.getByTestId('save-movement').click();

  await expect(page.getByTestId('movement-row')).toHaveCount(1);
  await expect(page.getByTestId('movement-row')).toContainText('Compra de reposición');
  await expect(page.getByTestId('movement-row')).toContainText('FAC-001');
});

test('R-PS-04: importación CSV con vista previa', async ({ page }) => {
  await login(page);
  await page.getByTestId('import-excel').click();
  await expect(page.getByTestId('import-products-modal')).toBeVisible();

  const csv = [
    'nombre,descripcion,categoria,sku,precio_venta,costo,stock_inicial,stock_minimo,codigo_barras,marca',
    'Producto Importado,Desde CSV,Demo,SKU-IMP-01,99.00,50.00,3,1,750999,ACME',
  ].join('\n');
  await page.getByTestId('import-file-input').setInputFiles({
    name: 'productos.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(csv),
  });

  await expect(page.getByTestId('import-preview')).toContainText('Producto Importado');
  await page.getByTestId('confirm-import').click();
  await expect(page.getByTestId('import-result')).toContainText('1 importados');

  await page.getByTestId('cancel-import').click();
  await expect(
    page.getByTestId('catalog-row').filter({ hasText: 'Producto Importado' }),
  ).toHaveCount(1);
});

test('R-PS-05: listas de precio y precios por producto', async ({ page }) => {
  await login(page);

  await expect(page.getByTestId('price-list-row')).toHaveCount(1);
  await expect(page.getByTestId('price-list-row')).toContainText('Mayorista');

  await page.getByTestId('select-price-list').click();
  await expect(page.getByTestId('price-item-row')).toHaveCount(1);
  await expect(page.getByTestId('price-item-row')).toContainText('Ultra-Comfort Wireless');
  await expect(page.getByTestId('price-item-row')).toContainText('C$199.99');

  await page.getByTestId('new-price-list').click();
  await expect(page.getByTestId('price-list-modal')).toBeVisible();
  await page.getByTestId('price-list-code').fill('minorista');
  await page.getByTestId('price-list-name').fill('Minorista');
  await page.getByTestId('save-price-list').click();
  await expect(page.getByTestId('price-list-row')).toHaveCount(2);
});

test('R-PS-06: tarifas por fecha y escalas por cantidad', async ({ page }) => {
  await login(page);

  await page.getByTestId('product-pricing-item').selectOption('p-1');
  await expect(page.getByTestId('tariff-row')).toHaveCount(1);
  await expect(page.getByTestId('scale-row')).toHaveCount(1);
  await expect(page.getByTestId('tariff-row')).toContainText('C$250.00');
  await expect(page.getByTestId('scale-row')).toContainText('C$1,500.00');

  await page.getByTestId('new-tariff').click();
  await expect(page.getByTestId('tariff-modal')).toBeVisible();
  await page.getByTestId('tariff-from').fill('2026-12-01');
  await page.getByTestId('tariff-to').fill('2026-12-15');
  await page.getByTestId('tariff-price').fill('300.00');
  await page.getByTestId('save-tariff').click();
  await expect(page.getByTestId('tariff-row')).toHaveCount(2);

  await page.getByTestId('new-scale').click();
  await expect(page.getByTestId('scale-modal')).toBeVisible();
  await page.getByTestId('scale-from').fill('1');
  await page.getByTestId('scale-to').fill('9');
  await page.getByTestId('scale-price').fill('1800.00');
  await page.getByTestId('save-scale').click();
  await expect(page.getByTestId('scale-row')).toHaveCount(2);
});

test('R-PS-07: cupones de descuento', async ({ page }) => {
  await login(page);

  await expect(page.getByTestId('coupon-row')).toHaveCount(1);
  await expect(page.getByTestId('coupon-row')).toContainText('VERANO-25');
  await expect(page.getByTestId('coupon-row')).toContainText('10%');

  await page.getByTestId('new-coupon').click();
  await expect(page.getByTestId('coupon-modal')).toBeVisible();
  await page.getByTestId('coupon-code').fill('FIJO-5');
  await page.getByTestId('coupon-name').fill('Descuento fijo');
  await page.getByTestId('coupon-type').selectOption('monto_fijo');
  await page.getByTestId('coupon-value').fill('5.00');
  await page.getByTestId('save-coupon').click();
  await expect(page.getByTestId('coupon-row')).toHaveCount(2);
});

test('R-PS-08: esquemas de atributos y valores del producto', async ({ page }) => {
  await login(page);

  await expect(page.getByTestId('attribute-schema-row')).toHaveCount(1);
  await expect(page.getByTestId('attribute-schema-row')).toContainText('Electronics');

  await page.getByTestId('attribute-product').selectOption('p-1');
  await expect(page.getByTestId('attribute-field-color')).toBeVisible();
  await page.getByTestId('attribute-field-color').fill('Negro');
  await page.getByTestId('save-attributes').click();
  await expect(page.getByTestId('attributes-saved')).toBeVisible();
});

test('R-PS-09: series y serialización', async ({ page }) => {
  await login(page);

  await page.getByTestId('serial-product').selectOption('p-1');
  await expect(page.getByTestId('serial-row')).toHaveCount(1);
  await expect(page.getByTestId('serial-row')).toContainText('SN-2026-0001');

  await page.getByTestId('serial-enabled').check();
  await expect(page.getByTestId('serial-enabled')).toBeChecked();

  await page.getByTestId('new-serial-unit').click();
  await expect(page.getByTestId('serial-modal')).toBeVisible();
  await page.getByTestId('serial-number').fill('SN-2026-0002');
  await page.getByTestId('save-serial').click();
  await expect(page.getByTestId('serial-row')).toHaveCount(2);
});

test('R-PS-10: imágenes del producto', async ({ page }) => {
  await login(page);

  await page.getByTestId('image-product').selectOption('p-1');
  await expect(page.getByTestId('images-empty')).toBeVisible();

  await page.getByTestId('image-file').setInputFiles({
    name: 'producto.png',
    mimeType: 'image/png',
    buffer: Buffer.from('fake-image'),
  });
  await page.getByTestId('upload-image').click();

  await expect(page.getByTestId('product-image-card')).toHaveCount(1);
  await page.getByTestId('delete-product-image').click();
  await expect(page.getByTestId('product-image-card')).toHaveCount(0);
});

test('R-PS-11: ubicaciones, stock y transferencias', async ({ page }) => {
  await login(page);

  await expect(page.getByTestId('location-row')).toHaveCount(2);
  await expect(page.getByTestId('location-row').first()).toContainText('Bodega central');

  await page.getByTestId('select-location').first().click();
  await expect(page.getByTestId('location-stock-row')).toHaveCount(1);
  await expect(page.getByTestId('location-stock-row')).toContainText('5');

  const stockInput = page.getByTestId('stock-input-p-1');
  await stockInput.fill('8');
  await page.getByTestId('save-stock-p-1').click();
  await expect(page.getByTestId('location-stock-row')).toContainText('8');

  await page.getByTestId('transfer-item').selectOption('p-1');
  await page.getByTestId('transfer-origin').selectOption('loc-1');
  await page.getByTestId('transfer-destination').selectOption('loc-2');
  await page.getByTestId('transfer-quantity').fill('2');
  await page.getByTestId('submit-transfer').click();
  await expect(page.getByTestId('transfer-saved')).toBeVisible();
});
