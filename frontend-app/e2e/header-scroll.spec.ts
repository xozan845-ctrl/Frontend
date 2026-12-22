import { test, expect } from '@playwright/test';
import { mockApi } from './api-mock';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

// regression: header-scroll-logo — toda la cabecera sale de forma conjunta.
test('desliza la cabecera completa y no deja el logo visible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 760, height: 440 });
  await page.goto('/crear-empresa');
  const header = page.locator('app-header');
  const logo = header.locator('a').first();
  await expect(header).toBeVisible();
  const duration = await header.evaluate((node) => getComputedStyle(node).transitionDuration);
  expect(duration.split(',').some((value) => parseFloat(value) > 0)).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 5));
  await expect(header).toHaveAttribute('inert', '');
  await expect
    .poll(() => header.evaluate((node) => Number(getComputedStyle(node).opacity)))
    .toBe(0);
  const bounds = await header.evaluate((node) => node.getBoundingClientRect().bottom);
  expect(bounds).toBeLessThanOrEqual(0);
  await expect(logo).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect
    .poll(() => header.evaluate((node) => Number(getComputedStyle(node).opacity)))
    .toBe(1);
  await expect(logo).toBeVisible();
});

const routes = [
  '/crear-empresa?vertical=retail&pack=pack_retail&intent=create',
  '/login',
  '/register',
  '/recuperar',
  '/plans',
  '/tienda/tienda-demo/shop',
  '/tienda/tienda-demo/producto/p-1',
  '/tienda/tienda-demo/carrito',
  '/tienda/tienda-demo/wishlist',
];

for (const width of [390, 1440]) {
  for (const theme of ['light', 'dark'] as const) {
    // regression: header-scroll — contrato común de todas las rutas públicas.
    test(`header solo al inicio: ${width}px, ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.addInitScript((value) => localStorage.setItem('ecom_theme', value), theme);

      for (const route of routes) {
        await page.goto(route);
        const header = page.locator('app-header');
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect(header).toBeVisible();
        const glass = await header.locator('header').evaluate((node) => {
          const style = getComputedStyle(node);
          return { background: style.backgroundColor, blur: style.backdropFilter };
        });
        const height = await header.evaluate((node) => node.getBoundingClientRect().height);
        const mainTop = await page
          .locator('main')
          .evaluate((node) => node.getBoundingClientRect().top);
        // Algunos formularios sin footer no generan scroll en pantallas altas;
        // el header solo debe ocultarse cuando la página realmente se desplaza.
        const canScroll = await page.evaluate(
          () => document.documentElement.scrollHeight - window.innerHeight > 1,
        );

        for (const y of canScroll ? [2, 320, 160] : []) {
          await page.evaluate((position) => window.scrollTo(0, position), y);
          await expect(header).toBeHidden();
          await expect(header).toHaveAttribute('inert', '');
          expect(await header.evaluate((node) => node.getBoundingClientRect().height)).toBe(height);
          expect(
            await page
              .locator('main')
              .evaluate((node) => node.getBoundingClientRect().top + scrollY),
          ).toBeCloseTo(mainTop, 0);
        }

        await page.evaluate(() => window.scrollTo(0, 0));
        await expect(header).toBeVisible();
        await expect(header).not.toHaveAttribute('inert', '');
        expect(
          await header.locator('header').evaluate((node) => {
            const style = getComputedStyle(node);
            return { background: style.backgroundColor, blur: style.backdropFilter };
          }),
        ).toEqual(glass);
      }
    });
  }
}

test('el scroll cierra el menú móvil y sus enlaces ocultos no reciben foco', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/plans', { waitUntil: 'domcontentloaded' });
  const header = page.locator('app-header');
  await page.getByRole('button', { name: 'Menú', exact: true }).click();
  await expect(header.locator('[role="presentation"]')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 320));
  await expect(header).toBeHidden();
  await expect(header.locator('[role="presentation"]')).toHaveCount(0);
  await page.keyboard.press('Tab');
  expect(await header.evaluate((node) => node.contains(document.activeElement))).toBe(false);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(header).toBeVisible();
  await expect(header.locator('[role="presentation"]')).toHaveCount(0);
});
