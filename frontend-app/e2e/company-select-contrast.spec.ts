import { expect, test, type Page } from '@playwright/test';
import { mockApi } from './api-mock';

async function expectReadableOptions(page: Page, labels: string[], dark: boolean) {
  for (const label of labels) {
    const select = page.getByRole('combobox', { name: label, exact: true });
    await expect(select).toBeVisible();
    await expect(select.locator('option').nth(1)).toBeAttached();
    const options = await select.locator('option').evaluateAll((items) => {
      // Chromium can return colors in OKLCH. The canvas converts them to sRGB for WCAG.
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext('2d')!;
      const rgba = (color: string) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        return Array.from(context.getImageData(0, 0, 1, 1).data);
      };
      const luminance = (rgb: number[]) =>
        rgb.slice(0, 3).reduce((total, channel, index) => {
          const s = channel / 255;
          const linear = s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          return total + linear * [0.2126, 0.7152, 0.0722][index]!;
        }, 0);

      return items.map((option) => {
        const style = getComputedStyle(option);
        const foreground = luminance(rgba(style.color));
        const background = rgba(style.backgroundColor);
        const backgroundLight = luminance(background);
        return {
          scheme: style.colorScheme,
          alpha: background[3],
          contrast:
            (Math.max(foreground, backgroundLight) + 0.05) /
            (Math.min(foreground, backgroundLight) + 0.05),
        };
      });
    });
    expect(options.length).toBeGreaterThan(1);
    for (const option of options) {
      expect(option.scheme).toBe(dark ? 'dark' : 'light');
      expect(option.alpha).toBe(255);
      expect(option.contrast).toBeGreaterThanOrEqual(4.5);
    }
  }
}

for (const theme of ['dark', 'light']) {
  test.describe(theme, () => {
    test.beforeEach(async ({ page }) => {
      await mockApi(page);
      await page.addInitScript((selectedTheme) => {
        localStorage.setItem('ecom_theme', selectedTheme);
      }, theme);
    });

    test('contraste en el asistente', async ({ page }) => {
      await page.goto('/crear-empresa', { waitUntil: 'domcontentloaded' });
      await page.locator('#name').fill('Vendedor Demo');
      await page.locator('#email').fill('vendedor@tienda.test');
      await page.locator('#password').fill('secreto123');
      await page.getByRole('button', { name: 'Crear cuenta y continuar' }).click();
      await expect(
        page.getByRole('heading', { name: 'Configura tu empresa, negocio y tienda' }),
      ).toBeVisible();
      await page.getByTestId('company-vertical').selectOption('retail');
      await expectReadableOptions(
        page,
        ['Rubro del negocio *', 'Pack de capacidades *', 'Región tributaria de la empresa *'],
        theme === 'dark',
      );
    });

    test('contraste en el panel de empresa', async ({ page }) => {
      await page.goto('/login?returnUrl=%2Fapp%2Fempresa%2Fconfiguracion', {
        waitUntil: 'domcontentloaded',
      });
      await page.locator('#email').fill('empresario-nuevo@tienda.test');
      await page.locator('#password').fill('secreto1');
      await page.getByRole('button', { name: 'Ingresar' }).click();
      await expect(page.getByTestId('create-company-form')).toBeVisible();
      await page.getByText('Datos fiscales y de contacto (opcional)', { exact: true }).click();
      await expectReadableOptions(
        page,
        ['Modalidad logística', 'Tipo de empresa', 'Moneda'],
        theme === 'dark',
      );
    });

    test('contraste en gestión de negocios', async ({ page }) => {
      await page.goto('/login?returnUrl=%2Fapp%2Fempresa%2Fnegocios', {
        waitUntil: 'domcontentloaded',
      });
      await page.locator('#email').fill('empresario@tienda.test');
      await page.locator('#password').fill('secreto1');
      await page.getByRole('button', { name: 'Ingresar' }).click();
      await expect(page.getByTestId('company-businesses-page')).toBeVisible();

      await page.getByTestId('company-business-create').click();
      await expect(page.getByTestId('company-business-modal')).toBeVisible();
      await page.getByTestId('company-business-vertical').selectOption('retail');
      await expectReadableOptions(page, ['Vertical', 'Pack'], theme === 'dark');
    });
  });
}
