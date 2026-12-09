import { test as base, expect, type Page } from '@playwright/test';
import { mockApi } from './api-mock';

const login = async (page: Page, returnUrl: string, path: string) => {
  await page.goto(`/login?returnUrl=${encodeURIComponent(returnUrl)}`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('#email').fill('empresario@tienda.test');
  await page.locator('#password').fill('secreto1');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL((url) => url.pathname === path, { timeout: 30_000 });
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

test('R-PS-14: gastos reales contra el API', async ({ page }) => {
  await login(page, '/app/empresa/gastos', '/app/empresa/gastos');
  await expect(page.getByTestId('expense-kpi-day')).toBeVisible();
  await expect(page.getByTestId('expense-row')).toHaveCount(0);

  await page.getByTestId('expense-new').click();
  await page.locator('#expense-concept').fill('Publicidad en redes');
  await page.locator('#expense-amount').fill('150');
  await page.getByTestId('expense-save').click();

  await expect(page.getByTestId('expense-row')).toHaveCount(1);
  await expect(page.getByTestId('expense-row')).toContainText('Publicidad en redes');
});

test('R-PS-15: cuentas por pagar reales contra el API', async ({ page }) => {
  await login(page, '/app/empresa/cuentas-por-pagar', '/app/empresa/cuentas-por-pagar');
  await expect(page.getByTestId('payables-kpi-pending')).toBeVisible();
  await expect(page.getByTestId('payable-row')).toHaveCount(0);

  await page.locator('#payable-supplier').fill('Distribuidora Central');
  await page.locator('#payable-concept').fill('Factura 001');
  await page.locator('#payable-due-date').fill('2026-12-31');
  await page.locator('#payable-amount').fill('500');
  await page.getByTestId('payable-submit').click();

  await expect(page.getByTestId('payable-row')).toHaveCount(1);
  await expect(page.getByTestId('payable-row')).toContainText('Distribuidora Central');
});
