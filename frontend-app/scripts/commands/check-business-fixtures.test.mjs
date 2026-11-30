import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkBusinessFixtures, validateOpenApiValue } from './check-business-fixtures.mjs';

test('retail y farmacia cumplen el OpenAPI aceptado por los adapters', () => {
  assert.equal(checkBusinessFixtures(), 2);
});
test('detecta campos obligatorios y tipos incompatibles del contrato', () => {
  const schema = {
    type: 'object',
    required: ['features'],
    properties: { features: { type: 'array', items: { type: 'string' } } },
  };
  assert.throws(() => validateOpenApiValue({}, schema, {}), /required/);
  assert.throws(() => validateOpenApiValue({ features: [3] }, schema, {}), /string/);
  assert.throws(() => validateOpenApiValue({ features: 'catalogo.items' }, schema, {}), /array/);
  assert.throws(() => validateOpenApiValue(null, schema, {}), /object/);
});
test('comprueba UUID, nulabilidad y versiones numéricas sin inventar esquemas', () => {
  validateOpenApiValue(null, { type: 'string', nullable: true }, {});
  assert.throws(
    () => validateOpenApiValue('invalid', { type: 'string', format: 'uuid' }, {}),
    /uuid/,
  );
  assert.throws(() => validateOpenApiValue(1.5, { type: 'integer' }, {}), /integer/);
  assert.throws(() => validateOpenApiValue('1', { type: 'number' }, {}), /number/);
  assert.throws(() => validateOpenApiValue('x', { type: 'string', enum: ['a'] }, {}), /enum/);
  assert.throws(() => validateOpenApiValue({}, { $ref: '#/missing' }, {}), /inexistente/);
  assert.throws(() => validateOpenApiValue({}, { $ref: 'external' }, {}), /locales/);
  assert.throws(() => validateOpenApiValue({}, {}, {}), /no soportado/);
});
