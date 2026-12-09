import { test as base, expect, type Page } from '@playwright/test';
import { mockApi } from './api-mock';

const login = async (page: Page) => {
  await page.goto('/login?returnUrl=%2Fapp%2Fempresa%2Fclientes', {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('#email').fill('empresario@tienda.test');
  await page.locator('#password').fill('secreto1');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL((url) => url.pathname === '/app/empresa/clientes', { timeout: 30_000 });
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

test('R-PS-16: clientes reales contra el API', async ({ page }) => {
  await login(page);
  await expect(page.getByTestId('clients-kpi-total')).toBeVisible();

  await page.getByTestId('clients-new').click();
  await expect(page.getByTestId('client-dialog')).toBeVisible();
  await page.getByTestId('client-name').fill('Carla Méndez');
  await page.getByTestId('client-email').fill('carla@correo.com');
  await page.getByTestId('submit-client').click();

  await expect(page.getByTestId('client-dialog')).toHaveCount(0);
  await expect(page.getByTestId('client-row').filter({ hasText: 'Carla Méndez' })).toHaveCount(1);
});
