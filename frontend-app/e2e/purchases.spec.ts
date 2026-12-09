import { test as base, expect, type Page } from '@playwright/test';
import { mockApi } from './api-mock';

const login = async (page: Page) => {
  await page.goto('/login?returnUrl=%2Fapp%2Fempresa%2Fcompras', {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('#email').fill('empresario@tienda.test');
  await page.locator('#password').fill('secreto1');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL((url) => url.pathname === '/app/empresa/compras', { timeout: 30_000 });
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

test('R-PS-12: proveedores reales en compras', async ({ page }) => {
  await login(page);
  await expect(page.getByTestId('company-purchases-page')).toBeVisible();

  await page.getByTestId('purchase-tab-suppliers').click();
  await expect(page.getByTestId('purchase-suppliers-empty')).toBeVisible();

  await page.getByTestId('purchase-suppliers-new').click();
  await expect(page.getByTestId('purchase-supplier-dialog')).toBeVisible();
  await page.locator('#purchase-supplier-name').fill('Distribuidora Central');
  await page.getByTestId('purchase-supplier-save').click();

  await expect(page.getByTestId('purchase-suppliers-row')).toHaveCount(1);
  await expect(page.getByTestId('purchase-suppliers-row')).toContainText('Distribuidora Central');
});

test('R-PS-13: compra directa contra el API', async ({ page }) => {
  await login(page);
  await expect(page.getByTestId('company-purchases-page')).toBeVisible();
  await expect(page.getByTestId('purchase-history-empty')).toBeVisible();

  await page.getByTestId('purchase-action-direct').click();
  await expect(page.getByTestId('purchase-direct-dialog')).toBeVisible();
  await page.locator('#purchase-direct-concept').fill('Mantenimiento del local');
  await page.locator('#purchase-direct-amount').fill('50');
  await page.getByTestId('purchase-direct-save').click();

  await expect(page.getByTestId('purchase-direct-dialog')).toBeHidden();
  await expect(page.getByTestId('purchase-history-row')).toHaveCount(1);
  await expect(page.getByTestId('purchase-history-row')).toContainText('Mantenimiento del local');
  await expect(page.getByTestId('purchase-history-row')).toContainText('Recibida');
});
