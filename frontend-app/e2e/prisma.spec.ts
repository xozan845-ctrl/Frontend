import { expect, test } from '@playwright/test';
import { mockApi } from './api-mock';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test('Prisma conserva el acceso a ayuda y a los formularios en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/login');

  const header = page.locator('app-header');
  const help = header.getByRole('button', { name: 'Ayuda' });
  await expect(help).toBeVisible();
  await expect(header.getByRole('navigation')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ingresar' })).toBeDisabled();

  await help.focus();
  await page.keyboard.press('Enter');
  await expect(help).toHaveAttribute('aria-expanded', 'true');
  await expect(header.getByRole('button', { name: 'Chat por WhatsApp' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(help).toHaveAttribute('aria-expanded', 'false');
  await expect(help).toBeFocused();

  await page.getByRole('link', { name: 'Regístrate', exact: true }).click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(page.getByLabel('Nombre completo')).toBeVisible();
  await page.getByRole('link', { name: 'Crear empresa', exact: true }).click();

  await expect(page).toHaveURL(/\/crear-empresa$/);
  await expect(help).toBeVisible();
  await expect(
    page.getByText('Paso 1 de 4', { exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Pasos para crear tu empresa' }).getByRole('listitem'),
  ).toHaveCount(4);
  await expect(page.getByRole('heading', { name: 'Cuenta de empresario' })).toBeVisible();
  await expect(page.locator('img[src="/images/prisma/rayo.webp"]')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Crear cuenta y continuar' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('el progreso de empresa aparece en el panel del rayo en escritorio', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/crear-empresa');
  const list = page.getByRole('list', { name: 'Pasos para crear tu empresa' });
  await expect(list.locator('[aria-current="step"]')).toContainText('Cuenta');
  await expect(list.getByRole('listitem').last()).toContainText('Listo');
  for (const step of ['Cuenta', 'Empresa y tienda', 'Productos', 'Listo']) {
    const label = list.getByText(step, { exact: true });
    await expect(label).toBeInViewport();
    expect(await label.evaluate((node) => node.clientWidth)).toBeGreaterThan(1);
  }
  const panel = page
    .locator('div')
    .filter({ has: list })
    .filter({
      has: page.locator('img[src="/images/prisma/rayo.webp"]'),
    })
    .last();
  await expect(panel.locator('img[src="/images/prisma/rayo.webp"]')).toBeVisible();
  await expect
    .poll(() =>
      panel
        .locator('img[src="/images/prisma/rayo.webp"]')
        .evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);
});
