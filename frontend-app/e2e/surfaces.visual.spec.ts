import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { mockApi, storefrontDe } from './api-mock';

/**
 * Regresión visual de superficies principales de la guía (claro/oscuro).
 *
 * Complementa `glass.visual.spec.ts`: aquí se capturan login, hero del
 * storefront (con fondo multimedia real), catálogo, planes y dos pantallas del
 * backoffice. La red de imágenes y fuentes se estabiliza para que el snapshot
 * dependa del sistema visual y no de recursos externos.
 */
const STORE = '/tienda/tienda-demo';

const PRODUCT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="#e9edf2"/><rect x="130" y="150" width="340" height="300" rx="42" fill="#d5dce5"/><circle cx="300" cy="270" r="72" fill="#f1f4f8"/><rect x="210" y="360" width="180" height="20" rx="10" fill="#c0cad6"/></svg>`;

const HERO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="720" viewBox="0 0 1440 720"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c2735"/><stop offset="0.55" stop-color="#11161d"/><stop offset="1" stop-color="#07090c"/></linearGradient><radialGradient id="b" cx="78%" cy="25%" r="55%"><stop offset="0" stop-color="#2f7dff" stop-opacity="0.85"/><stop offset="1" stop-color="#0055ff" stop-opacity="0"/></radialGradient></defs><rect width="1440" height="720" fill="url(#g)"/><rect width="1440" height="720" fill="url(#b)"/><path d="M760 720 L1040 250 L1190 390 L1440 110 L1440 720 Z" fill="#0b1017" opacity="0.72"/><circle cx="1120" cy="220" r="120" fill="#3c8dff" opacity="0.28"/></svg>`;

const HERO_DATA_URI = `data:image/svg+xml,${encodeURIComponent(HERO_SVG)}`;

const test = base.extend<{ apiMock: void }>({
  apiMock: [
    async ({ page }, use) => {
      await stabilizeNetwork(page);
      await mockApi(page, { stubImages: false });
      await page.route(
        (url) => url.hostname === 'images.unsplash.com',
        (route) =>
          route.fulfill({
            status: 200,
            contentType: 'image/svg+xml',
            body: PRODUCT_SVG,
          }),
      );
      await use();
    },
    { auto: true },
  ],
});

const stabilizeNetwork = async (page: Page) => {
  await page.route('**/*', (route) => {
    const url = route.request().url();
    let hostname = '';
    try {
      hostname = new URL(url).hostname;
    } catch {
      return route.continue();
    }
    if (hostname === 'fonts.googleapis.com' || hostname === 'fonts.gstatic.com') {
      return route.abort();
    }
    return route.continue();
  });
};

const stabilizePage = async (page: Page) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => Array.from(document.images).every((image) => image.complete));
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        caret-color: transparent !important;
      }
      app-pwa-notice, app-toast, app-floating-support { display: none !important; }
      header.glass-bar { position: static !important; }
    `,
  });
};

const setTheme = async (page: Page, theme: 'light' | 'dark') => {
  await page.addInitScript((value) => {
    localStorage.setItem('ecom_theme', value);
  }, theme);
};

const login = async (page: Page, returnUrl: string, email: string) => {
  await page.goto(`/login?returnUrl=${encodeURIComponent(returnUrl)}`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('#email').fill(email);
  await page.locator('#password').fill('secreto1');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL(`**${returnUrl}`, { timeout: 30_000 });
};

const shot = async (page: Page, target: Locator | Page, name: string, fullPage = false) => {
  if (target !== page) await target.scrollIntoViewIfNeeded();
  await expect(target).toHaveScreenshot(name, {
    animations: 'disabled',
    caret: 'hide',
    fullPage,
    maxDiffPixelRatio: 0.02,
  });
};

const withHeroMedia = async (page: Page) => {
  await page.route('**/api/v2/tiendas/tienda-demo', async (route) => {
    const response = storefrontDe('tienda-demo') as { tienda: Record<string, unknown> };
    response.tienda = {
      ...response.tienda,
      background_objeto_id: 'hero-bg',
      background_media_type: 'imagen',
      background_url: HERO_DATA_URI,
      background_alt: 'Campaña de la tienda',
      background_overlay: 35,
      background_position: 'center',
      background_activo: true,
    };
    await route.fulfill({ json: response });
  });
};

for (const theme of ['light', 'dark'] as const) {
  test(`Superficies de la guía: login en tema ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await setTheme(page, theme);
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#email')).toBeVisible();
    await stabilizePage(page);

    await shot(page, page, `surfaces-login-${theme}.png`, true);
  });
}

test('Superficies de la guía: creación de empresa', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/crear-empresa', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('app-create-store')).toBeVisible();
  await stabilizePage(page);

  await shot(page, page, 'surfaces-create-company.png', true);
});

test('Superficies de la guía: hero del storefront con fondo multimedia', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await withHeroMedia(page);
  await page.goto(STORE, { waitUntil: 'domcontentloaded' });
  const hero = page.locator('[data-testid="storefront-section-hero"]');
  await expect(hero).toBeVisible({ timeout: 30_000 });
  await stabilizePage(page);

  await expect(hero).toHaveClass(/storefront-hero--media/);
  await expect(page.locator('[data-testid="storefront-hero-background-image"]')).toBeVisible();
  await shot(page, hero, 'surfaces-storefront-hero-media.png');
});

test('Superficies de la guía: catálogo del storefront', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${STORE}/shop`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('app-product-card').first()).toBeVisible({ timeout: 30_000 });
  await stabilizePage(page);

  await shot(page, page.locator('app-product-list'), 'surfaces-storefront-catalog.png');
});

test('Superficies de la guía: planes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/plans', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('main')).toBeVisible();
  await stabilizePage(page);

  await shot(page, page.locator('main'), 'surfaces-plans.png');
});

test('Superficies de la guía: analítica de empresa', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await login(page, '/app/empresa/estadisticas', 'empresario@tienda.test');
  await expect(page.getByTestId('company-analytics-page')).toBeVisible();
  await stabilizePage(page);

  await shot(page, page, 'surfaces-company-analytics.png', true);
});

test('Superficies de la guía: ajustes de tienda con preajustes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await login(page, '/app/tienda/ajustes', 'vendedor@tienda.test');
  await expect(page.getByTestId('store-settings-page')).toBeVisible();
  await stabilizePage(page);

  await shot(page, page, 'surfaces-store-settings.png', true);
});
