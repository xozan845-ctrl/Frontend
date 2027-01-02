import { test as base, expect, type Page } from '@playwright/test';
import { mockApi, storefrontDe } from './api-mock';

/**
 * UX-01 — regresión de la cabecera pública.
 *
 * La cabecera plataforma y la del storefront deben caber desde 320 px sin
 * desbordamiento horizontal, sin solapamientos entre controles y conservando
 * objetivos táctiles de 44 px. En escritorio (>= 1280 px) se mantiene la
 * composición editorial original.
 */
const STORE = '/tienda/tienda-demo';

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

interface HeaderControl {
  label: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

interface HeaderMetrics {
  scrollWidth: number;
  clientWidth: number;
  headerScrollWidth: number;
  headerClientWidth: number;
  controls: HeaderControl[];
  outOfBounds: string[];
  overlaps: string[];
  smallTargets: string[];
}

const open = (page: Page, url: string) => page.goto(url, { waitUntil: 'domcontentloaded' });

const waitForHeader = async (page: Page) => {
  await expect(page.locator('app-header header')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

const measureHeader = (page: Page): Promise<HeaderMetrics> =>
  page.evaluate(() => {
    const header = document.querySelector<HTMLElement>('app-header header');
    if (!header) throw new Error('No se encontró la cabecera pública');

    const viewportWidth = document.documentElement.clientWidth;
    const isExposed = (element: Element): boolean => {
      let node: Element | null = element;
      while (node && node !== header) {
        const style = getComputedStyle(node);
        if (
          style.display === 'none' ||
          style.visibility === 'hidden' ||
          Number(style.opacity) === 0
        ) {
          return false;
        }
        if (node.hasAttribute('inert') || node.getAttribute('aria-hidden') === 'true') {
          return false;
        }
        node = node.parentElement;
      }
      return true;
    };

    const controls: HeaderControl[] = [...header.querySelectorAll<HTMLElement>('a, button, input')]
      .filter((element) => isExposed(element))
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          label:
            element.getAttribute('aria-label') ||
            element.getAttribute('placeholder') ||
            element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 40) ||
            element.tagName.toLowerCase(),
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom,
          width: rect.width,
          height: rect.height,
        };
      })
      .filter((control) => control.width > 0 && control.height > 0);

    const outOfBounds = controls
      .filter((control) => control.left < -0.5 || control.right > viewportWidth + 0.5)
      .map((control) => `${control.label} [${control.left}, ${control.right}]`);

    const overlaps: string[] = [];
    for (let i = 0; i < controls.length; i += 1) {
      for (let j = i + 1; j < controls.length; j += 1) {
        const a = controls[i];
        const b = controls[j];
        if (
          a.left < b.right - 0.5 &&
          b.left < a.right - 0.5 &&
          a.top < b.bottom - 0.5 &&
          b.top < a.bottom - 0.5
        ) {
          overlaps.push(`${a.label} ↔ ${b.label}`);
        }
      }
    }

    const smallTargets = controls
      .filter((control) => control.width < 44 || control.height < 44)
      .map((control) => `${control.label} (${control.width}×${control.height})`);

    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: viewportWidth,
      headerScrollWidth: header.scrollWidth,
      headerClientWidth: header.clientWidth,
      controls,
      outOfBounds,
      overlaps,
      smallTargets,
    };
  });

const expectNoHeaderOverflow = async (page: Page, touch = false) => {
  const metrics = await measureHeader(page);
  const details = JSON.stringify(metrics.controls);

  expect(
    metrics.scrollWidth,
    `Desbordamiento horizontal del documento: ${JSON.stringify(metrics)}`,
  ).toBeLessThanOrEqual(metrics.clientWidth);
  expect(
    metrics.headerScrollWidth,
    `Desbordamiento horizontal de la cabecera: ${JSON.stringify(metrics)}`,
  ).toBeLessThanOrEqual(metrics.headerClientWidth);
  expect(metrics.outOfBounds, `Controles fuera del viewport: ${details}`).toEqual([]);
  expect(metrics.overlaps, `Controles solapados: ${details}`).toEqual([]);
  if (touch) {
    expect(metrics.smallTargets, `Objetivos táctiles menores de 44 px: ${details}`).toEqual([]);
  }
};

test('regression: UX-01 — cabecera de plataforma sin desbordamiento entre 320 y 1440 px', async ({
  page,
}) => {
  for (const width of [320, 360, 390, 430, 667, 768, 820, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 640 : 900 });
    await open(page, '/recuperar');
    await waitForHeader(page);
    await expectNoHeaderOverflow(page, width < 768);
  }
});

for (const theme of ['light', 'dark'] as const) {
  test(`regression: UX-01 — cabecera de plataforma en tema ${theme} sin desbordamiento`, async ({
    page,
  }) => {
    await page.addInitScript((value) => localStorage.setItem('ecom_theme', value), theme);
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 800 });
      await open(page, '/plans');
      await waitForHeader(page);
      if (theme === 'dark') {
        await expect(page.locator('html')).toHaveClass(/dark/);
      }
      await expectNoHeaderOverflow(page, width < 768);
    }
  });
}

test('regression: UX-01 — cabecera storefront sin solapamientos ni desbordamiento responsive', async ({
  page,
}) => {
  for (const width of [320, 390, 430, 768, 820, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: width < 768 ? 640 : 900 });
    await open(page, `${STORE}/shop`);
    await expect(page.getByTestId('storefront-name')).toBeVisible();
    await waitForHeader(page);
    await expectNoHeaderOverflow(page, width < 768);
  }
});

test('regression: UX-01 — storefront conserva la cabecera de escritorio desde 1280 px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, `${STORE}/shop`);
  await expect(page.getByTestId('storefront-name')).toBeVisible();
  await waitForHeader(page);

  await expect(page.getByRole('link', { name: 'Catálogo', exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Carrito', exact: true })).toContainText('Carrito');
  await expect(page.getByTestId('search-input')).toBeVisible();
  await expectNoHeaderOverflow(page);
});

test('regression: UX-01 — marca larga se trunca sin desbordar y conserva el nombre completo', async ({
  page,
}) => {
  const longBrand = 'Tienda Demo de Artículos Artesanales y Productos Exclusivos';
  await page.route('**/api/v2/tiendas/tienda-demo', async (route) => {
    const data = storefrontDe('tienda-demo') as { tienda: Record<string, unknown> };
    data.tienda = { ...data.tienda, nombre: longBrand };
    await route.fulfill({ json: data });
  });

  for (const width of [320, 768, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page, `${STORE}/shop`);
    await waitForHeader(page);

    const brand = page.getByRole('link', { name: new RegExp(longBrand, 'i') }).first();
    await expect(brand).toBeVisible();
    await expect(brand).toHaveAttribute('title', longBrand);
    await expectNoHeaderOverflow(page, width < 768);
  }
});

test('regression: UX-01 — cabecera storefront con carrito y favoritos no desborda en móvil', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, `${STORE}/shop`);
  await expect(page.getByTestId('storefront-name')).toBeVisible();

  await page.getByRole('button', { name: 'Añadir al Carrito', exact: true }).first().click();
  const cart = page.getByRole('button', { name: 'Carrito', exact: true }).first();
  await expect(cart).toContainText('1');

  await page.locator('app-product-card h3').first().click();
  await page.waitForURL(/\/producto\//, { timeout: 30_000 });
  await page.getByRole('button', { name: 'Añadir a favoritos', exact: true }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  const wishlist = page.getByRole('link', { name: 'Lista de deseos', exact: true }).first();
  await expect(wishlist).toContainText('1');

  await expectNoHeaderOverflow(page, true);
});

for (const path of ['/recuperar', `${STORE}/shop`]) {
  test(`regression: UX-01 — menú móvil accesible con teclado y Escape en ${path}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, path);
    await waitForHeader(page);

    const trigger = page.getByRole('button', { name: 'Menú', exact: true });
    await expect(trigger).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toHaveAttribute('aria-controls', 'mobile-menu');

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const panel = page.locator('#mobile-menu');
    await expect(panel).not.toHaveAttribute('aria-hidden', 'true');
    await expect(panel).not.toHaveAttribute('inert', '');
    await expect(panel.getByRole('link', { name: 'Ingresar', exact: true })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toBeFocused();
    await expect(panel).toHaveAttribute('aria-hidden', 'true');
    await expect(panel).toHaveAttribute('inert', '');

    await page.keyboard.press('Tab');
    expect(await panel.evaluate((node) => node.contains(document.activeElement))).toBe(false);
  });
}
