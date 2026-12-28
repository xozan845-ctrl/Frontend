import { expect, test, type Locator } from '@playwright/test';
import { mockApi } from './api-mock';

async function expectReadableOptions(select: Locator, dark: boolean) {
  await expect(select).toBeVisible();
  await expect(select.locator('option').nth(1)).toBeAttached();
  const styles = await select.locator('option').evaluateAll((options) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d')!;
    // Canvas converts computed OKLCH colors to sRGB for the WCAG calculation.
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
    return options.map((option) => {
      const style = getComputedStyle(option);
      const foreground = luminance(rgba(style.color));
      const background = rgba(style.backgroundColor);
      const backgroundLight = luminance(background);
      return {
        dark: style.colorScheme === 'dark',
        alpha: background[3],
        contrast:
          (Math.max(foreground, backgroundLight) + 0.05) /
          (Math.min(foreground, backgroundLight) + 0.05),
      };
    });
  });
  for (const style of styles) {
    expect(style.dark).toBe(dark);
    if (dark) {
      expect(style.alpha).toBe(255);
      expect(style.contrast).toBeGreaterThanOrEqual(4.5);
    } else {
      expect(style.alpha).toBe(0);
    }
  }
}

for (const theme of ['dark', 'light']) {
  test(`los desplegables del catálogo conservan el contraste en tema ${theme}`, async ({
    page,
  }) => {
    await mockApi(page, { stubImages: true });
    await page.addInitScript((mode) => localStorage.setItem('ecom_theme', mode), theme);
    await page.goto('/login?returnUrl=%2Fapp%2Fempresa%2Fproductos', {
      waitUntil: 'domcontentloaded',
    });
    await page.locator('#email').fill('empresario@tienda.test');
    await page.locator('#password').fill('secreto1');
    await page.getByRole('button', { name: 'Ingresar' }).click();

    const dark = theme === 'dark';
    for (const id of ['catalog-brand-filter', 'catalog-sort', 'product-pricing-item']) {
      await expectReadableOptions(page.getByTestId(id), dark);
    }

    await page.getByTestId('new-product').click();
    await expectReadableOptions(page.getByTestId('product-modal-unit'), dark);
    await expectReadableOptions(page.getByTestId('product-modal-status'), dark);
    await page.getByTestId('modal-type-servicio').click();
    await expectReadableOptions(page.getByTestId('product-modal-service-unit'), dark);
    await page.getByTestId('close-product-modal').click();

    await page.getByTestId('inventory-settings').click();
    await expectReadableOptions(page.getByTestId('inventory-cost-method'), dark);
  });
}
