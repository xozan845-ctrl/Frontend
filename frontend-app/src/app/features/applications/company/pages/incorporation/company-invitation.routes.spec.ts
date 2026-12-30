import { COMPANY_INVITATION_ROUTES } from '../../company.routes';

function snapshot(
  params: Record<string, string> = {},
  query: Record<string, string> = {},
): {
  paramMap: { get: (key: string) => string | null };
  queryParamMap: { get: (key: string) => string | null };
} {
  const map = (values: Record<string, string>) => ({
    get: (key: string) => values[key] ?? null,
  });
  return { paramMap: map(params), queryParamMap: map(query) };
}

function redirectFor(path: string): (route: ReturnType<typeof snapshot>) => string {
  const route = COMPANY_INVITATION_ROUTES.find((item) => item.path === path);
  if (!route || typeof route.redirectTo !== 'function') {
    throw new Error(`No hay redirección para ${path}`);
  }
  return route.redirectTo as unknown as (route: ReturnType<typeof snapshot>) => string;
}

describe('COMPANY_INVITATION_ROUTES', () => {
  it('redirige los enlaces legados de vendedor al flujo vigente de incorporación', () => {
    const legacy = redirectFor('registro/vendedor');
    expect(legacy(snapshot({}, { token: ' token-1 ' }))).toBe('/incorporacion/token-1');
    expect(legacy(snapshot({}, {}))).toBe('/login');

    const short = redirectFor('i/:token');
    expect(short(snapshot({ token: 'token-2' }))).toBe('/incorporacion/token-2');
    expect(short(snapshot({ token: ' ' }))).toBe('/login');
  });

  it('conserva la ruta pública para crear tienda', () => {
    const route = COMPANY_INVITATION_ROUTES.find((item) => item.path === 'crear-tienda/:token');
    expect(route).toBeDefined();
    expect(typeof route?.loadChildren).toBe('function');
  });
});
