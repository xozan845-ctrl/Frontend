import { json, positiveInteger } from './validation.adapter';

describe('business configuration validation', () => {
  it('debe normalizar una versión numérica cuando llega como texto', () => {
    expect(positiveInteger('2')).toBe(2);
  });
  it.each([undefined, Infinity, NaN, () => true, JSON.parse('{"__proto__":{}}')])(
    'debe rechazar configuración no JSON o claves reservadas cuando llega del exterior: %j',
    (value) => {
      expect(() => json(value)).toThrow();
    },
  );
  it('debe conservar el contenido cuando es JSON válido', () => {
    expect(json({ fields: ['a', 1, true, null] })).toEqual({ fields: ['a', 1, true, null] });
  });
});
