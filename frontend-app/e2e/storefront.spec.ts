import { test as base, expect, type Page } from '@playwright/test';
import { mockApi } from './api-mock';

// El storefront es multi-tienda: todo vive bajo `/tienda/:storeId`. En el
// entorno `e2e` la API se responde con los fixtures de `api-mock.ts` (R-E-12).
const STORE = '/tienda/tienda-demo';

// Las páginas cargan imágenes externas (Unsplash) que pueden tardar; esperamos a
// que el DOM esté listo en lugar del evento `load` completo.
const open = (page: Page, url: string) => page.goto(url, { waitUntil: 'domcontentloaded' });

// Inicia sesión y vuelve a la ruta indicada (`returnUrl`).
const login = async (page: Page, returnUrl = `${STORE}/shop`, email = 'ana@tienda.com') => {
  await open(page, `/login?returnUrl=${encodeURIComponent(returnUrl)}`);
  await page.locator('#email').fill(email);
  await page.locator('#password').fill('secreto1');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL(new RegExp(returnUrl.replace(/\//g, '\\/')), { timeout: 30_000 });
};

// R-E-9: cero errores o warnings de consola durante el flujo. El fixture es
// `auto`, así que aplica a todas las pruebas y falla ante cualquier warning.
// `apiMock` (también `auto`) instala los fixtures del API antes de navegar.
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

test('R-E-1: el catálogo de la tienda carga productos y filtra por categoría', async ({ page }) => {
  await open(page, `${STORE}/shop`);

  await expect(page.getByTestId('storefront-name')).toContainText('Tienda Demo');
  await expect(page.getByTestId('storefront-description')).toContainText(
    'Storefront de demostración',
  );

  const cards = page.locator('app-product-card');
  // Las ofertas del fixture son 6: 3 Electronics, 2 Fitness, 1 Accessories.
  await expect(cards).toHaveCount(6);
  await expect(cards.filter({ hasText: /fitness|accessories/i })).toHaveCount(3);

  await page.getByRole('button', { name: 'Electronics', exact: true }).click();

  await expect(cards).toHaveCount(3);
  await expect(cards.filter({ hasText: /fitness|accessories/i })).toHaveCount(0);
});

test('R-E-2: el detalle de producto muestra el producto seleccionado', async ({ page }) => {
  await open(page, `${STORE}/shop`);
  const name = (await page.locator('app-product-card h3').first().innerText()).trim();

  await page.locator('app-product-card h3').first().click();
  await page.waitForURL(/\/producto\//, { timeout: 30_000 });

  await expect(page.getByText(name, { exact: false }).first()).toBeVisible();
});

test('R-E-3: agregar al carrito actualiza el contador del header', async ({ page }) => {
  // Invitado: el carrito es local y se vuelca al servidor al iniciar sesión.
  await open(page, `${STORE}/shop`);

  await page.getByRole('button', { name: 'Añadir al Carrito' }).first().click();

  await expect(page.getByLabel('Carrito').first()).toContainText('1');
});

test('R-E-4: el checkout está protegido por el guard de sesión', async ({ page }) => {
  await open(page, `${STORE}/checkout`);

  await expect(page).toHaveURL(/\/login/);
});

test('R-E-5: login habilita el checkout', async ({ page }) => {
  await login(page, `${STORE}/shop`);

  await expect(page.getByRole('button', { name: 'Salir' })).toBeVisible();

  // Navegación intra-app (SPA) hasta el checkout, protegido pero con sesión.
  await page.getByRole('button', { name: 'Añadir al Carrito' }).first().click();
  // La navegación pública reaparece únicamente al regresar al inicio.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByLabel('Carrito').first().click();
  await page.getByRole('button', { name: 'Procesar Orden' }).click();

  await expect(page).toHaveURL(/\/checkout/);
});

test('R-E-6: la wishlist persiste entre recargas', async ({ page }) => {
  await open(page, `${STORE}/shop`);

  // Navegación intra-app al detalle y alta en la wishlist.
  await page.locator('app-product-card h3').first().click();
  await page.waitForURL(/\/producto\//, { timeout: 30_000 });
  await page.getByRole('button', { name: 'Añadir a favoritos' }).click();

  await page.evaluate(() => window.scrollTo(0, 0));

  await expect(page.getByLabel('Lista de deseos').first()).toContainText('1');

  await page.getByLabel('Lista de deseos').first().click();
  await expect(page).toHaveURL(/\/wishlist/);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByLabel('Lista de deseos').first()).toContainText('1');
});

test('R-E-7: la búsqueda autocompleta ofrece el producto', async ({ page }) => {
  await open(page, `${STORE}/shop`);

  await page.getByPlaceholder('Buscar productos, categorías...').fill('keyboard');

  const option = page.locator(`#search-dropdown a[href^="${STORE}/producto/"]`).first();
  await expect(option).toBeVisible();
  await expect(option).toContainText('Keyboard', { ignoreCase: true });

  const href = await option.getAttribute('href');
  await open(page, href as string);

  await expect(page).toHaveURL(/\/producto\//);
});

test('R-E-8: una ruta inexistente muestra el 404', async ({ page }) => {
  await open(page, '/ruta-que-no-existe');

  await expect(page.getByText('404 - Página no encontrada')).toBeVisible();
});

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`R-E-15: se puede crear una empresa paso a paso a ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await open(
      page,
      viewport.width === 390
        ? '/crear-empresa?vertical=retail&pack=pack_retail&intent=create'
        : '/crear-empresa',
    );

    const checkProgress = async (step: number) => {
      await expect(page.locator('app-header, app-footer')).toHaveCount(0);
      await expect(
        page.getByRole('button', { name: 'Abrir soporte y contacto directo' }),
      ).toBeVisible();
      await expect(page.getByTestId(`step-${step}`)).toHaveAttribute('aria-current', 'step');
      await expect(
        page.getByText(`Paso ${step} de 4`, { exact: true }).filter({ visible: true }),
      ).toBeInViewport();
      await expect(page.getByTestId('prisma-logo')).toBeVisible({
        visible: viewport.width === 1440,
      });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        viewport.width,
      );
    };

    const layoutMetrics = async () => {
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
          }),
      );
      return page.evaluate(() => {
        const box = (testId: string) => {
          const element = document.querySelector(`[data-testid="${testId}"]`);
          if (!element) throw new Error(`Falta el elemento ${testId}`);
          const rect = element.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, width: rect.width };
        };
        const rail = box('create-store-rail');
        const card = box('create-store-card');
        return {
          railWidth: rail.width,
          cardWidth: card.width,
          blockCenterY: (Math.min(rail.top, card.top) + Math.max(rail.bottom, card.bottom)) / 2,
          horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      });
    };

    // Paso 1 · cuenta de empresario
    await expect(page.getByRole('heading', { name: 'Cuenta de empresario' })).toBeVisible();
    let step1CardWidth = 0;
    if (viewport.width === 1440) {
      const step1Metrics = await layoutMetrics();
      step1CardWidth = step1Metrics.cardWidth;
      expect(step1Metrics.horizontalOverflow).toBe(false);
      expect(step1Metrics.railWidth).toBeGreaterThanOrEqual(390);
      expect(step1Metrics.cardWidth).toBeGreaterThanOrEqual(640);
      expect(step1Metrics.cardWidth).toBeLessThanOrEqual(700);
      expect(Math.abs(step1Metrics.blockCenterY - 450)).toBeLessThanOrEqual(8);
    }
    await page.locator('#name').fill('Vendedor Demo');
    await page.locator('#email').fill('vendedor@tienda.test');
    await page.locator('#password').fill('secreto123');
    await page.getByRole('button', { name: 'Crear cuenta y continuar' }).click();

    // Paso 2 · empresa, negocio principal y primera tienda
    await expect(
      page.getByRole('heading', { name: 'Configura tu empresa, negocio y tienda' }),
    ).toBeVisible();
    await checkProgress(2);
    if (viewport.width === 1440) {
      const step2Metrics = await layoutMetrics();
      expect(step2Metrics.horizontalOverflow).toBe(false);
      expect(step2Metrics.railWidth).toBeGreaterThanOrEqual(390);
      expect(step2Metrics.cardWidth).toBeGreaterThan(step1CardWidth);
      expect(step2Metrics.cardWidth).toBeGreaterThanOrEqual(740);
      expect(step2Metrics.cardWidth).toBeLessThanOrEqual(800);
    }
    await page.locator('#company-name').fill('Mi Empresa');
    await page.locator('#business-name').fill('Mi Empresa Retail');
    await page.locator('#company-vertical').selectOption('retail');
    await page.locator('#company-pack').selectOption('pack_retail|1');
    await page.locator('#company-region').selectOption('NI');
    await page.locator('#store-name').fill('Mi Tienda');
    await page.getByTestId('create-store-submit').click();

    // Paso 3 · productos: cada alta se abre desde la tarjeta “Agregar más”.
    await expect(
      page.getByRole('heading', { name: 'Publica tus primeros productos' }),
    ).toBeVisible();
    await checkProgress(3);
    if (viewport.width === 1440) {
      const step3Metrics = await layoutMetrics();
      expect(step3Metrics.horizontalOverflow).toBe(false);
      expect(step3Metrics.cardWidth).toBeGreaterThanOrEqual(640);
      expect(step3Metrics.cardWidth).toBeLessThanOrEqual(700);
      expect(Math.abs(step3Metrics.blockCenterY - 450)).toBeLessThanOrEqual(8);
    }
    await expect(page.getByTestId('publish-products')).toBeDisabled();
    await page.getByTestId('add-new-product').click();
    await expect(page.getByTestId('new-product-modal')).toBeVisible();
    await page.getByTestId('new-product-sku').fill('SKU-DEMO-01');
    await page.getByTestId('new-product-name').fill('Producto demo');
    await page.getByTestId('new-product-category').fill('General');
    await page.getByTestId('new-product-price').fill('100.00');
    await page.getByTestId('new-product-stock').fill('5');
    await page.getByTestId('new-product-sale-price').fill('115.00');
    await page.getByTestId('save-new-product').click();
    await expect(page.getByTestId('new-product-card-0')).toContainText('Producto demo');
    await expect(
      page.getByRole('progressbar', { name: 'Productos agregados para publicar' }),
    ).toHaveAttribute('value', '1');
    await page.getByTestId('skip-products').click();

    // Un empresario termina el onboarding en su workspace de gestión.
    await expect(page).toHaveURL(/\/app\/empresa\/inicio/);
    if (viewport.width === 390) {
      await page.getByRole('button', { name: 'Navegación de la empresa' }).click();
    }
    await expect(page.getByTestId('company-nav-inicio')).toBeVisible();
  });
}

test('R-E-20: la raíz resuelve tienda, alta y login', async ({ page }) => {
  await open(page, '/?tienda=tienda-demo');
  await page.waitForURL(/\/tienda\/tienda-demo\/shop/, { timeout: 30_000 });
  await expect(page.locator('app-product-card').first()).toBeVisible({ timeout: 30_000 });

  await open(page, '/?vertical=retail&pack=pack_retail&intent=create');
  await page.waitForURL(/\/crear-empresa/, { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Cuenta de empresario' })).toBeVisible();

  await open(page, '/');
  await page.waitForURL(/\/login/, { timeout: 30_000 });
  await expect(page.getByRole('button', { name: 'Ingresar' })).toBeVisible();
});

// R-E-28: el comprador confirma la orden desde el checkout y llega a la
// confirmación con la orden creada (`POST /orders`, ADR-35).
test('R-E-28: el comprador confirma su orden', async ({ page }) => {
  await login(page, `${STORE}/shop`);

  await page.getByRole('button', { name: 'Añadir al Carrito' }).first().click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByLabel('Carrito').first().click();
  await page.getByRole('button', { name: 'Procesar Orden' }).click();
  await expect(page).toHaveURL(/\/checkout/);

  await page.getByRole('button', { name: 'Confirmar Orden' }).click();

  await expect(page).toHaveURL(/\/checkout\/confirmacion/);
  await expect(page.getByTestId('order-confirmation')).toBeVisible();
  await expect(page.getByTestId('order-confirmation')).toContainText('Confirmada');
});

// R-PS-20: las reseñas públicas muestran la compra verificada.
test('R-PS-20: el detalle muestra reseñas con compra verificada', async ({ page }) => {
  await open(page, `${STORE}/shop`);
  await page.locator(`a[href^="${STORE}/producto/"]`).first().click();
  await expect(page.getByText('Reseñas del Producto')).toBeVisible();
  await expect(page.getByTestId('review-verified')).toBeVisible();
});

// R-E-40: la home refleja la personalización, contenido y tema de la tienda.
test('R-E-40: la home muestra anuncio, secciones, políticas y redes de la tienda', async ({
  page,
}) => {
  await open(page, STORE);

  await expect(page.getByTestId('storefront-announcement')).toContainText('Envío gratis este mes');
  await expect(page.getByTestId('storefront-section-hero')).toContainText('Tienda Demo');
  await expect(page.getByTestId('storefront-section-sobre-nosotros')).toContainText(
    'Somos una tienda de demostración.',
  );
  await expect(page.getByTestId('storefront-policy-envio')).toContainText('Envío en 24 h');
  await expect(page.getByTestId('storefront-social-instagram')).toBeVisible();
  await expect(page.getByTestId('storefront-contact-email')).toContainText(
    'contacto@tienda-demo.test',
  );
  await expect(page.getByTestId('storefront-contact-location')).toContainText('Calle 1 #100');
  await expect(page.getByTestId('storefront-contact-location')).toContainText(
    'Managua, Managua, Nicaragua',
  );
  await expect(page.getByTestId('storefront-contact-whatsapp')).toHaveAttribute(
    'href',
    'https://wa.me/50588880000',
  );
  await expect(page.locator('app-header')).toContainText('Tienda Demo');
  await expect(page.locator('app-footer')).toContainText('Tienda Demo');
  await expect(page.locator('body')).not.toContainText('Quantum Store');
  await expect(page.locator('body')).not.toContainText('Diseño. Poder. Futuro.');
});

test('R-E-41: el tema de la tienda aplica variables CSS y plantilla', async ({ page }) => {
  await open(page, STORE);
  await expect(page.getByTestId('storefront-shell')).toBeVisible();

  const theme = await page.evaluate(() => ({
    accent: document.documentElement.style.getPropertyValue('--tienda-color-acento'),
    plantilla: document.documentElement.dataset['storefrontPlantilla'],
    mode: document.documentElement.dataset['storefrontMode'],
  }));

  expect(theme.accent).toBe('#0055FF');
  expect(theme.plantilla).toBe('clasica');
  expect(theme.mode).toBe('claro');
});

test('R-E-43: el vendedor edita datos y contacto y el storefront los consume', async ({ page }) => {
  await login(page, '/app/tienda/ajustes', 'vendedor@tienda.test');
  await expect(page.getByTestId('store-settings-data')).toBeVisible();

  await page.getByTestId('store-settings-name').fill('Tienda Renovada');
  await page.getByTestId('store-settings-description').fill('Nueva descripción pública');
  await page.getByTestId('store-settings-contact-email').fill('hola@tienda.test');
  await page.getByTestId('store-settings-contact-phone').fill('+505 7777 1234');
  await page.getByTestId('store-settings-address').fill('Calle 2 #200');
  await page.getByTestId('store-settings-city').fill('León');
  await page.getByTestId('store-settings-department').fill('León');
  await page.getByTestId('store-settings-country').fill('Nicaragua');
  await page.getByTestId('store-settings-latitude').fill('12.434');
  await page.getByTestId('store-settings-longitude').fill('-86.878');
  await page.getByTestId('store-settings-save-data').click();
  await expect(page.getByTestId('store-settings-name')).toHaveValue('Tienda Renovada');

  await open(page, `${STORE}/shop`);
  await expect(page.getByTestId('storefront-name')).toContainText('Tienda Renovada');
  await expect(page.getByTestId('storefront-description')).toContainText(
    'Nueva descripción pública',
  );
  await expect(page.locator('app-header')).toContainText('Tienda Renovada');

  await open(page, STORE);
  await expect(page.getByTestId('storefront-contact-email')).toContainText('hola@tienda.test');
  await expect(page.getByTestId('storefront-contact-email')).toHaveAttribute(
    'href',
    'mailto:hola@tienda.test',
  );
  await expect(page.getByTestId('storefront-contact-location')).toContainText('Calle 2 #200');
  await expect(page.getByTestId('storefront-contact-location')).toContainText(
    'León, León, Nicaragua',
  );
  await expect(page.getByTestId('storefront-contact-whatsapp')).toHaveAttribute(
    'href',
    'https://wa.me/50577771234',
  );
});

test('R-E-42: el catálogo usa la identidad de la tienda y no muestra el badge fijo', async ({
  page,
}) => {
  await open(page, `${STORE}/shop`);

  await expect(page.getByTestId('storefront-name')).toContainText('Tienda Demo');
  await expect(page.getByTestId('storefront-description')).toContainText(
    'Storefront de demostración',
  );
  await expect(page.getByText('Temporada 2026')).toHaveCount(0);
  await expect(page.locator('app-header')).not.toContainText('Planes');
  await expect(page.locator('app-header')).not.toContainText('Quantum Store');
});
