import { test as base, expect, type Page } from '@playwright/test';
import { mockApi } from './api-mock';

// Personal de empresa (R-CP-1, R-U-11, R-DO-8): flujos herméticos sobre la
// configuración `e2e` con datos mock mutables del servicio de Personal.
const login = async (page: Page, returnUrl: string, email = 'empresario@tienda.test') => {
  await page.goto(`/login?returnUrl=${encodeURIComponent(returnUrl)}`, {
    waitUntil: 'domcontentloaded',
  });
  await page.locator('#email').fill(email);
  await page.locator('#password').fill('secreto1');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL(new RegExp(returnUrl.replace(/\//g, '\\/')), { timeout: 30_000 });
};

// R-E-9: cero errores o warnings de consola durante el flujo.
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

test('R-CP-1: el empresario gestiona asignaciones del equipo, transferencia e historial', async ({
  page,
}) => {
  await login(page, '/app/empresa/personal');
  await expect(page.getByTestId('company-personal-page')).toBeVisible();

  const rows = page
    .locator('[data-testid="company-personal-page"] table')
    .first()
    .locator('tbody tr');
  await expect(rows).toHaveCount(3);
  await expect(rows.filter({ hasText: 'Ana Pérez' })).toContainText('Vendedor de mostrador');
  await expect(rows.filter({ hasText: 'Ana Pérez' })).toContainText('Tienda Demo');
  await expect(rows.filter({ hasText: 'Luis Méndez' })).toContainText('suspendida');
  await expect(page.getByTestId('personal-assignment-protected-asignacion-owner')).toBeVisible();
  await expect(page.getByTestId('personal-team-history-toggle')).toContainText('(1)');

  await page.getByTestId('personal-team-search').fill('Luis');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Luis Méndez');
  await page.getByTestId('personal-team-search').fill('');

  await page.getByTestId('personal-team-history-toggle').click();
  const history = page.getByTestId('personal-team-history');
  await expect(history).toContainText('Carla Ruiz');
  await expect(history).toContainText('Cajero');

  // Reactivar una asignación suspendida.
  await page.getByTestId('personal-assignment-status-asignacion-luis').click();
  await expect(rows.filter({ hasText: 'Luis Méndez' })).toContainText('activa');
  await expect(page.getByTestId('personal-assignment-status-asignacion-luis')).toHaveText(
    'Suspender',
  );

  // Nueva asignación para una persona que ya está en el equipo.
  await page.getByTestId('personal-team-create').click();
  await expect(page.getByTestId('personal-assignment-form-card')).toBeVisible();
  await page.getByTestId('personal-assignment-user').selectOption('staff-ana');
  await page.locator('#assignment-role').selectOption('rol-vendedor');
  await page.locator('#assignment-store').selectOption('tienda-demo');
  await page.locator('#assignment-position').selectOption('puesto-demo');
  await page.getByTestId('personal-assignment-business').selectOption('negocio-demo');
  await page.getByTestId('personal-assignment-participation').fill('20');
  await page.getByTestId('personal-assignment-submit').click();
  await expect(page.getByTestId('personal-assignment-form-card')).toHaveCount(0);
  await expect(rows).toHaveCount(4);

  // Transferencia entre negocios de la empresa.
  const transferButton = page.getByTestId('personal-assignment-transfer-asignacion-ana');
  await expect(transferButton).toBeVisible();
  await transferButton.click();
  await expect(page.getByTestId('personal-transfer-form-card')).toBeVisible();
  await page.getByTestId('personal-transfer-business').selectOption('negocio-norte');
  await page.locator('#transfer-role').selectOption('rol-vendedor');
  await page.locator('#transfer-store').selectOption('tienda-demo');
  await page.locator('#transfer-position').selectOption('puesto-demo');
  await page.getByTestId('personal-transfer-submit').click();
  await expect(page.getByTestId('personal-transfer-form-card')).toHaveCount(0);
  await expect(rows.filter({ hasText: 'Ana Pérez' }).first()).toContainText('Negocio Norte');
});

test('R-CP-1: el empresario crea roles con catálogo de permisos y puestos con metadata', async ({
  page,
}) => {
  await login(page, '/app/empresa/personal');
  await expect(page.getByTestId('company-personal-page')).toBeVisible();

  await page.getByTestId('personal-tab-roles').click();
  await expect(page.getByTestId('personal-role-row')).toHaveCount(4);
  await expect(page.getByTestId('personal-role-protected-rol-empresario')).toBeVisible();

  await page.getByTestId('personal-role-create').click();
  await expect(page.getByTestId('personal-role-form-card')).toBeVisible();
  await page.getByTestId('personal-role-name').fill('Auditor de caja');
  await page.getByTestId('personal-role-code').fill('auditor_caja');
  await page.getByTestId('personal-role-business').selectOption('negocio-norte');
  await page.getByTestId('personal-permission-catalogo.leer').check();
  await page.getByTestId('personal-permission-ordenes.leer').check();
  await page.getByTestId('personal-role-submit').click();
  await expect(page.getByTestId('personal-role-form-card')).toHaveCount(0);
  await expect(page.getByTestId('personal-role-row')).toHaveCount(5);
  const createdRole = page.getByTestId('personal-role-row').filter({ hasText: 'Auditor de caja' });
  await expect(createdRole).toContainText('auditor_caja');
  await expect(createdRole).toContainText('Negocio Norte');
  await expect(createdRole).toContainText('2 acciones');

  await page.getByTestId('personal-tab-puestos').click();
  await expect(page.getByTestId('personal-position-row')).toHaveCount(2);
  await expect(page.getByTestId('personal-position-row').first()).toContainText(
    '{"zona":"mostrador"}',
  );

  await page.getByTestId('personal-position-create').click();
  await expect(page.getByTestId('personal-position-form-card')).toBeVisible();
  await page.getByTestId('personal-position-name').fill('Mostrador exprés');
  await page.getByTestId('personal-position-code').fill('mostrador_expres');
  await page.locator('#position-store').selectOption('tienda-demo');
  await page.getByTestId('personal-position-business').selectOption('negocio-demo');
  await page.getByTestId('personal-position-metadata').fill('{"zona":"mostrador","prioridad":1}');
  await page.getByTestId('personal-position-submit').click();
  await expect(page.getByTestId('personal-position-form-card')).toHaveCount(0);
  await expect(page.getByTestId('personal-position-row')).toHaveCount(3);
  const createdPosition = page
    .getByTestId('personal-position-row')
    .filter({ hasText: 'Mostrador exprés' });
  await expect(createdPosition).toContainText('Tienda Demo');
  await expect(createdPosition).toContainText('{"zona":"mostrador","prioridad":1}');
});

test('R-CP-1: el empresario filtra, reenvía y crea invitaciones por correo y WhatsApp', async ({
  page,
}) => {
  await login(page, '/app/empresa/personal');
  await expect(page.getByTestId('company-personal-page')).toBeVisible();
  await page.getByTestId('personal-tab-invitaciones').click();

  const rows = page
    .locator('[data-testid="company-personal-page"] table')
    .first()
    .locator('tbody tr');
  await expect(rows).toHaveCount(2);
  const pendingRow = rows.filter({ hasText: 'nuevo@empresa.test' });
  await expect(pendingRow).toContainText('Cajero');
  await expect(pendingRow).toContainText('Correo');
  await expect(pendingRow).toContainText('Pendiente');
  const expiredRow = rows.filter({ hasText: 'vencida@empresa.test' });
  await expect(expiredRow).toContainText('WhatsApp');
  await expect(expiredRow).toContainText('Expirada');

  await page.getByTestId('personal-invitations-status-filter').selectOption('expirada');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('vencida@empresa.test');
  await page.getByTestId('personal-invitations-status-filter').selectOption('todas');

  await page.getByTestId('personal-invitations-search').fill('nuevo@');
  await expect(rows).toHaveCount(1);
  await page.getByTestId('personal-invitations-search').fill('');

  // Reenviar una invitación expirada renueva el enlace y vuelve a pendiente.
  const resendExpired = page.getByTestId('personal-invitation-resend-invitacion-vencida');
  await expect(resendExpired).toBeVisible();
  await resendExpired.click();
  await expect(page.getByTestId('personal-invitation-created')).toBeVisible();
  await expect(page.getByTestId('personal-invitation-channel-badge')).toContainText('WhatsApp');
  await expect(page.getByTestId('personal-invitation-url')).toHaveValue(
    /incorporacion\/token-invitacion-vencida-/,
  );
  await expect(rows.filter({ hasText: 'vencida@empresa.test' })).toContainText('Pendiente');

  // Crear invitación por correo con rol, tienda, puesto y alcance.
  await page.getByTestId('personal-invitation-create').click();
  await expect(page.getByTestId('personal-invitation-form-card')).toBeVisible();
  await page.getByTestId('personal-invitation-email').fill('nueva@empresa.test');
  await page.locator('#invitation-name').fill('Nueva Persona');
  await page.locator('#invitation-role').selectOption('rol-vendedor');
  await page.locator('#invitation-store').selectOption('tienda-norte');
  await page.locator('#invitation-position').selectOption('puesto-demo');
  await page.getByTestId('personal-invitation-business').selectOption('negocio-demo');
  await page.getByTestId('personal-invitation-submit').click();
  await expect(page.getByTestId('personal-invitation-form-card')).toHaveCount(0);
  await expect(page.getByTestId('personal-invitation-created')).toContainText(
    'Enlace enviado por correo a nueva@empresa.test',
  );
  await expect(page.getByTestId('personal-invitation-channel-badge')).toContainText('Correo');
  await expect(page.getByTestId('personal-invitation-email-warning')).toHaveCount(0);
  await expect(rows).toHaveCount(3);

  // Crear invitación por WhatsApp con número obligatorio y enlace listo para compartir.
  await page.getByTestId('personal-invitation-create').click();
  await page.getByTestId('personal-invitation-channel-whatsapp').check();
  await expect(page.getByTestId('personal-invitation-whatsapp-phone')).toBeVisible();
  await page.getByTestId('personal-invitation-email').fill('whatsapp@empresa.test');
  await page.getByTestId('personal-invitation-whatsapp-phone').fill('50588881234');
  await page.locator('#invitation-role').selectOption('rol-demo');
  await page.locator('#invitation-store').selectOption('tienda-demo');
  await page.getByTestId('personal-invitation-submit').click();
  await expect(page.getByTestId('personal-invitation-form-card')).toHaveCount(0);
  await expect(page.getByTestId('personal-invitation-created')).toContainText(
    'Enlace listo para enviar por WhatsApp',
  );
  await expect(page.getByTestId('personal-invitation-channel-badge')).toContainText('WhatsApp');
  await expect(page.getByTestId('personal-invitation-share-whatsapp')).toHaveAttribute(
    'href',
    /wa\.me\/50588881234\?text=/,
  );
  await expect(rows).toHaveCount(4);
});

test('R-CP-1: la incorporación permite aceptar con la cuenta existente o iniciar sesión', async ({
  page,
}) => {
  await page.goto('/incorporacion/token-demo', { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('incorporation-details')).toBeVisible();
  await expect(page.getByTestId('incorporation-details')).toContainText('Empresa Demo');
  const loginLink = page.getByTestId('incorporation-login-link');
  await expect(loginLink).toHaveAttribute('href', /^\/login\?returnUrl=/);
  expect(decodeURIComponent((await loginLink.getAttribute('href')) ?? '')).toBe(
    '/login?returnUrl=/incorporacion/token-demo',
  );
  await expect(page.getByTestId('incorporation-accept-existing')).toHaveCount(0);

  await login(page, '/app/empresa/personal');
  await page.goto('/incorporacion/token-demo', { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('incorporation-details')).toBeVisible();
  const acceptExisting = page.getByTestId('incorporation-accept-existing');
  await expect(acceptExisting).toBeVisible({ timeout: 15_000 });
  await acceptExisting.click();
  await expect(page.getByTestId('incorporation-accepted')).toBeVisible();
  await expect(page.getByTestId('incorporation-accepted')).toContainText('Empresa Demo');
  await expect(page.getByTestId('incorporation-accepted')).toContainText('Cajero');
});
