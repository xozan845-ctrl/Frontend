import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Valida el subconjunto de OpenAPI usado por estos fixtures, sin otro DTO manual. */
export function validateOpenApiValue(value, schema, spec, path = '$') {
  if (schema.$ref) {
    assert.ok(schema.$ref.startsWith('#/'), 'Solo referencias locales');
    const resolved = schema.$ref
      .slice(2)
      .split('/')
      .reduce((node, key) => node?.[key], spec);
    assert.ok(resolved, `Referencia inexistente: ${schema.$ref}`);
    return validateOpenApiValue(value, resolved, spec, path);
  }
  if (value === null && schema.nullable) return;
  if (schema.enum) assert.ok(schema.enum.includes(value), `${path}: enum`);
  switch (schema.type) {
    case 'object':
      assert.ok(
        value !== null && typeof value === 'object' && !Array.isArray(value),
        `${path}: object`,
      );
      for (const key of schema.required ?? [])
        assert.ok(Object.hasOwn(value, key), `${path}.${key}: required`);
      for (const [key, child] of Object.entries(schema.properties ?? {})) {
        if (Object.hasOwn(value, key))
          validateOpenApiValue(value[key], child, spec, `${path}.${key}`);
      }
      break;
    case 'array':
      assert.ok(Array.isArray(value), `${path}: array`);
      value.forEach((item, index) =>
        validateOpenApiValue(item, schema.items, spec, `${path}[${index}]`),
      );
      break;
    case 'integer':
      assert.ok(Number.isInteger(value), `${path}: integer`);
      break;
    case 'number':
      assert.ok(typeof value === 'number' && Number.isFinite(value), `${path}: number`);
      break;
    case 'string':
    case 'boolean':
      assert.equal(typeof value, schema.type, `${path}: ${schema.type}`);
      if (schema.format === 'uuid')
        assert.match(value, /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, `${path}: uuid`);
      break;
    default:
      assert.fail(`Tipo OpenAPI no soportado en ${path}: ${schema.type}`);
  }
}

export function checkBusinessFixtures() {
  const spec = JSON.parse(
    readFileSync(new URL('../../docs/contracts/identity-v2.openapi.json', import.meta.url), 'utf8'),
  );
  for (const fixture of ['retail', 'pharmacy']) {
    const value = JSON.parse(
      readFileSync(
        new URL(
          `../../src/app/features/domains/businesses/adapters/business-manifest/fixtures/${fixture}.fixture.json`,
          import.meta.url,
        ),
        'utf8',
      ),
    );
    validateOpenApiValue(
      value,
      { $ref: '#/components/schemas/ManifiestoEmpresaResponseDto' },
      spec,
    );
  }
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(`Fixtures de negocio compatibles con OpenAPI: ${checkBusinessFixtures()}.`);
}
