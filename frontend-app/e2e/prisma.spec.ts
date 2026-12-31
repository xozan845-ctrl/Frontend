import { expect, test } from '@playwright/test';
import { mockApi } from './api-mock';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test('Prisma muestra solo el soporte flotante junto a los formularios en móvil', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/login');

  const layout = page.locator('app-header, app-footer');
  const help = page.getByRole('button', { name: 'Abrir soporte y contacto directo' });
  const logo = page.getByRole('img', { name: 'TectoWave' });
  await expect(logo).toBeInViewport();
  await expect(help).toBeVisible();
  await expect(layout).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ingresar' })).toBeDisabled();

  await help.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Cerrar menú de ayuda' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(page.getByRole('button', { name: 'Chat por WhatsApp' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(help).toHaveAttribute('aria-expanded', 'false');
  await expect(help).toBeFocused();

  await page.getByRole('link', { name: 'Regístrate', exact: true }).click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(logo).toBeInViewport();
  await expect(page.getByLabel('Nombre completo')).toBeVisible();
  await expect(layout).toHaveCount(0);
  await expect(help).toBeVisible();
  await page.getByRole('link', { name: 'Crear empresa', exact: true }).click();

  await expect(page).toHaveURL(/\/crear-empresa$/);
  await expect(layout).toHaveCount(0);
  await expect(help).toBeVisible();
  await expect(
    page.getByText('Paso 1 de 4', { exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Pasos para crear tu empresa' }).getByRole('listitem'),
  ).toHaveCount(4);
  await expect(page.getByRole('heading', { name: 'Cuenta de empresario' })).toBeVisible();
  await expect(page.getByTestId('prisma-logo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Crear cuenta y continuar' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('el progreso de empresa aparece junto al logo de TectoWave en escritorio', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/crear-empresa?vertical=retail&pack=pack_retail&intent=create');
  await expect(
    page.getByRole('button', { name: 'Abrir soporte y contacto directo' }),
  ).toBeVisible();
  await expect(page.locator('app-header, app-footer')).toHaveCount(0);
  const list = page.getByRole('list', { name: 'Pasos para crear tu empresa' });
  const logo = page.getByRole('img', { name: 'TectoWave' });
  await expect(list.locator('[aria-current="step"]')).toContainText('Cuenta');
  await expect(list.getByRole('listitem').last()).toContainText('Listo');
  for (const step of ['Cuenta', 'Empresa y tienda', 'Productos', 'Listo']) {
    const label = list.getByText(step, { exact: true });
    await expect(label).toBeInViewport();
    expect(await label.evaluate((node) => node.clientWidth)).toBeGreaterThan(1);
  }
  const panel = page.locator('div').filter({ has: list }).filter({ has: logo }).last();
  await expect(panel.getByRole('img', { name: 'TectoWave' })).toBeInViewport();
  await expect
    .poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
});
