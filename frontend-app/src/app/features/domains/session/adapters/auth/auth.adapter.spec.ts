import { adaptUserFromBackend, adaptAuthResponseFromBackend } from './auth.adapter';

const user = { id: 'user-1', correo: 'ana@tienda.test', nombre: 'Ana', rol: 'empresario' };

describe('auth.adapter', () => {
  it('debe tratar la verificación requerida como registro pendiente sin instalar tokens', () => {
    expect(
      adaptAuthResponseFromBackend({ data: { usuario: user, verificacion_requerida: true } }),
    ).toMatchObject({ verificationRequired: true, user: { id: 'user-1' } });
    expect(
      adaptAuthResponseFromBackend({ data: { usuario: user, verificacion_requerida: true } }).token,
    ).toBeUndefined();
  });
  it.each([
    null,
    undefined,
    [],
    {},
    { ...user, id: '' },
    { ...user, id: null },
    { ...user, correo: '' },
    { ...user, rol: '' },
  ])('debe rechazar contratos incompletos cuando falta una identidad verificable: %j', (raw) => {
    expect(() => adaptUserFromBackend(raw)).toThrow('Contrato de sesión inválido');
  });

  it('debe separar empresa negocio y tienda cuando identity entrega los tres contextos', () => {
    expect(
      adaptUserFromBackend({
        ...user,
        tenant_id: 'empresa-1',
        negocio_id: 'negocio-2',
        tienda_id: 'tienda-3',
        permisos: ['catalogo.leer'],
      }),
    ).toMatchObject({
      tenantId: 'empresa-1',
      businessId: 'negocio-2',
      storeId: 'tienda-3',
      permissions: ['catalogo.leer'],
    });
  });

  it('debe rechazar el contexto cuando un negocio no tiene empresa', () => {
    expect(() => adaptUserFromBackend({ ...user, negocio_id: 'negocio-1' })).toThrow(
      'negocio sin empresa',
    );
  });

  it.each([
    { tenant_id: 12 },
    { negocio_id: [] },
    { tienda_id: {} },
    { permisos: 'admin' },
    { permisos: ['leer', 12] },
  ])(
    'debe rechazar permisos y contextos mal formados cuando llegan del servidor: %j',
    (context) => {
      expect(() => adaptUserFromBackend({ ...user, ...context })).toThrow(
        'Contrato de sesión inválido',
      );
    },
  );

  it('debe desenvolver el perfil cuando auth me responde con envelope', () => {
    expect(
      adaptUserFromBackend({
        data: { user_id: 'user-2', email: 'ana@tienda.test', rol: 'comprador' },
      }).id,
    ).toBe('user-2');
  });

  it('debe conservar aliases documentados cuando el contrato legacy está completo', () => {
    expect(
      adaptUserFromBackend({
        user_id: 12,
        email: 'ana@tienda.test',
        full_name: 'Ana Pérez',
        roles: ['vendedor'],
        avatar_url: 'foto.png',
      }),
    ).toMatchObject({ id: 12, name: 'Ana Pérez', role: 'vendedor', avatar: 'foto.png' });
  });

  it('debe usar el correo de respaldo cuando la identidad conserva id y rol', () => {
    expect(adaptUserFromBackend({ id: 'u1', rol: 'comprador' }, 'ana@tienda.test').email).toBe(
      'ana@tienda.test',
    );
  });

  it.each(['token', 'access_token', 'jwt', 'accessToken'])(
    'debe adaptar la sesión cuando el token llega como %s',
    (key) => {
      expect(
        adaptAuthResponseFromBackend({ [key]: 'access', user, refresh_token: 'refresh' }),
      ).toMatchObject({ token: 'access', refreshToken: 'refresh' });
    },
  );

  it.each([
    null,
    {},
    { access_token: 'access' },
    { usuario: user },
    { access_token: 12, usuario: user },
  ])('debe fallar cerrado cuando la respuesta no representa una sesión: %j', (raw) => {
    expect(() => adaptAuthResponseFromBackend(raw)).toThrow('Contrato de sesión inválido');
  });
});
