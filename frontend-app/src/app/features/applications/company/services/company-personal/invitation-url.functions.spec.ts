import { normalizeInvitationUrl } from './invitation-url.functions';

describe('normalizeInvitationUrl', () => {
  it('reemplaza el origen loopback y convierte el enlace legado a la ruta corta', () => {
    expect(
      normalizeInvitationUrl(
        'http://localhost:5173/registro/vendedor?token=abc#inicio',
        'https://app.test/',
      ),
    ).toBe('https://app.test/i/abc#inicio');
    expect(
      normalizeInvitationUrl(
        'http://127.0.0.1:5173/registro/vendedor?token=abc',
        'https://app.test',
      ),
    ).toBe('https://app.test/i/abc');
    expect(
      normalizeInvitationUrl(
        'http://localhost:5173/registro/vendedor?token=abc&origen=web',
        'https://app.test',
      ),
    ).toBe('https://app.test/i/abc?origen=web');
  });

  it('funciona en desarrollo y conserva enlaces ya cortos o públicos', () => {
    expect(
      normalizeInvitationUrl(
        'http://localhost:5173/registro/vendedor?token=abc',
        'http://localhost:4200',
      ),
    ).toBe('http://localhost:4200/i/abc');
    expect(normalizeInvitationUrl('http://localhost:5173/i/abc', 'http://localhost:4200')).toBe(
      'http://localhost:4200/i/abc',
    );
    expect(normalizeInvitationUrl('https://app.test/i/abc', 'https://otro.test')).toBe(
      'https://app.test/i/abc',
    );
    expect(
      normalizeInvitationUrl('http://localhost:5173/crear-tienda/token-1', 'https://app.test'),
    ).toBe('https://app.test/crear-tienda/token-1');
    expect(normalizeInvitationUrl('not-a-url', 'https://app.test')).toBe('not-a-url');
    expect(normalizeInvitationUrl('', 'https://app.test')).toBe('');
    expect(normalizeInvitationUrl('http://[invalida', 'https://app.test')).toBe('http://[invalida');
  });
});
