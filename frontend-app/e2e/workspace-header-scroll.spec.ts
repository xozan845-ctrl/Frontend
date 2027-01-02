import { test, expect, type Locator, type Page } from '@playwright/test';
import { mockApi } from './api-mock';

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

async function openWorkspace(page: Page, path: string, email: string, marker: string) {
  await page.goto('/login?returnUrl=' + encodeURIComponent(path), {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('#email').fill(email);
  await page.locator('#password').fill('secreto1');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL((url) => url.pathname === path);
  await expect(page.getByTestId(marker)).toBeVisible();
}

const scrollTo = (page: Page, top: number) =>
  page.evaluate((position) => window.scrollTo({ top: position, behavior: 'instant' }), top);

function documentTop(content: Locator) {
  return content.evaluate((node) => node.getBoundingClientRect().top + window.scrollY);
}

async function expectDirectionalScroll(page: Page, bar: Locator, content: Locator) {
  await expect(bar).toBeVisible();
  await expect(bar).not.toHaveAttribute('inert');
  const height = (await bar.boundingBox())!.height;
  const contentTop = await documentTop(content);
  const distance = await page.evaluate(() => {
    const available = document.documentElement.scrollHeight - window.innerHeight;
    return Math.min(240, available);
  });
  expect(distance, 'La página debe desplazarse para probar el ocultamiento').toBeGreaterThan(12);

  await scrollTo(page, distance);
  await expect(bar).toHaveAttribute('inert', '');
  await expect
    .poll(() => bar.evaluate((node) => node.getBoundingClientRect().bottom))
    .toBeLessThanOrEqual(0);
  expect(await bar.evaluate((node) => node.getBoundingClientRect().height)).toBeCloseTo(height, 0);
  expect(await documentTop(content)).toBeCloseTo(contentTop, 0);

  await scrollTo(page, distance - 8);
  await expect(bar).toBeVisible();
  await expect(bar).not.toHaveAttribute('inert');
  await expect.poll(() => bar.evaluate((node) => node.getBoundingClientRect().top)).toBe(0);

  await scrollTo(page, 0);
  await expect(bar).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth),
  );
}

const workspaces = [
  {
    path: '/app/tienda/ventas/nuevo',
    email: 'vendedor@tienda.test',
    marker: 'new-order-page',
    width: 390,
    theme: 'dark',
  },
  {
    path: '/app/empresa/inicio',
    email: 'empresario@tienda.test',
    marker: 'company-dashboard-page',
    width: 768,
    theme: 'light',
  },
  {
    path: '/app/admin/inventario',
    email: 'admin@tienda.test',
    marker: 'admin-inventory-page',
    width: 390,
    theme: 'light',
  },
  {
    path: '/app/logistica/dashboard',
    email: 'empresario-logistica@tienda.test',
    marker: 'logistica-dashboard',
    width: 866,
    theme: 'dark',
  },
] as const;

for (const { path, email, marker, width, theme } of workspaces) {
  // regression: workspace-header-scroll — el contenido queda libre al bajar (R-UX-2).
  test('la barra sigue la dirección de scroll en ' + path, async ({ page }) => {
    await page.setViewportSize({ width, height: 400 });
    await page.addInitScript((value) => localStorage.setItem('ecom_theme', value), theme);
    await openWorkspace(page, path, email, marker);

    const bar = page.locator('app-workspace-shell .glass-bar.sticky');
    await expectDirectionalScroll(page, bar, page.getByTestId(marker));
  });
}

test('el menú lateral se mantiene accesible en móvil y se conserva en escritorio', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1023, height: 550 });
  await openWorkspace(page, '/app/tienda/ventas/nuevo', 'vendedor@tienda.test', 'new-order-page');
  const bar = page.getByTestId('workspace-mobile-bar');
  const toggle = page.getByTestId('vendor-sidebar-toggle');

  await page.keyboard.press('Tab');
  await toggle.focus();
  await scrollTo(page, 260);
  await expect(toggle).toBeFocused();
  await expect(bar).toBeInViewport();
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await scrollTo(page, 400);
  await expect(bar).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');

  await page.setViewportSize({ width: 1024, height: 550 });
  await expect(bar).toBeHidden();
  await expect(
    page.getByRole('complementary', { name: 'Navegación del panel del vendedor' }),
  ).toBeVisible();
});

for (const { path, marker, button, anchor } of [
  {
    path: '/app/tienda/ventas/nuevo',
    marker: 'new-order-page',
    button: 'goto-recent-orders',
    anchor: 'pedidos-recientes',
  },
  {
    path: '/app/tienda/facturacion/nueva',
    marker: 'billing-new-invoice-page',
    button: 'billing-goto-recent-invoices',
    anchor: 'facturas-recientes',
  },
]) {
  test('el destino queda visible al ir a ' + anchor, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 600 });
    await openWorkspace(page, path, 'vendedor@tienda.test', marker);
    await page.getByTestId(button).click();

    const bar = page.getByTestId('workspace-mobile-bar');
    const target = page.locator('#' + anchor);
    await expect(target).toBeInViewport();
    await expect(bar).toHaveAttribute('inert', '');
    const position = await page.evaluate(() => window.scrollY);
    expect(position).toBeGreaterThan(12);
    await scrollTo(page, position - 8);
    await expect(bar).toBeInViewport();
    await expect
      .poll(async () => (await target.boundingBox())!.y - (await bar.boundingBox())!.height)
      .toBeGreaterThanOrEqual(0);
  });
}

test('Scraper AI usa el scroll de la ventana y conserva la navegación al chat', async ({
  page,
}) => {
  await page.route('**/ai-api/**', (route) => route.fulfill({ json: {} }));
  await page.setViewportSize({ width: 390, height: 360 });
  await page.goto('/ia', { waitUntil: 'domcontentloaded' });
  const panel = page.getByTestId('ai-connection-panel');
  await expect(panel).toBeVisible();
  const bar = page.locator('app-ai-scraper-shell header.glass-bar');
  await expectDirectionalScroll(page, bar, panel);

  await bar.getByRole('link', { name: 'Chat', exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === '/ia/chat');
  await expect(bar).toBeVisible();
});
