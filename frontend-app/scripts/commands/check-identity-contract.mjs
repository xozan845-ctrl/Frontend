import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const snapshotUrl = new URL('../../docs/contracts/identity-v2.openapi.json', import.meta.url);
const OPERATIONS = [
  ['get', '/api/v2/packs/verticales'],
  ['get', '/api/v2/packs'],
  ['get', '/api/v2/packs/{codigo}/{version}'],
  ['get', '/api/v2/auth/negocios'],
  ['post', '/api/v2/auth/negocio-activo'],
  ['get', '/api/v2/empresas/{empresaId}/negocios'],
  ['get', '/api/v2/empresas/{empresaId}/negocios/{negocioId}/features'],
  ['post', '/api/v2/empresas'],
  ['post', '/api/v2/empresas/{empresaId}/negocios'],
];

/** Compara operaciones y referencias transitivas sin duplicar DTOs. */
export function checkIdentityContract(
  published,
  accepted = JSON.parse(readFileSync(snapshotUrl, 'utf8')),
) {
  assert.match(published.openapi, /^3\./, 'Se requiere OpenAPI 3');
  const visited = new Set();
  function compare(actual, expected, label) {
    assert.deepEqual(actual, expected, `Contrato distinto: ${label}`);
    function visit(value) {
      if (!value || typeof value !== 'object') return;
      if (value.$ref) {
        const ref = value.$ref;
        assert.ok(ref.startsWith('#/'), `Referencia externa no soportada: ${ref}`);
        if (!visited.has(ref)) {
          visited.add(ref);
          const resolve = (spec) =>
            ref
              .slice(2)
              .split('/')
              .reduce((node, key) => node?.[key], spec);
          assert.ok(resolve(accepted), `Referencia no resuelta: ${ref}`);
          compare(resolve(published), resolve(accepted), ref);
        }
      }
      Object.values(value).forEach(visit);
    }
    visit(expected);
  }
  for (const [method, path] of OPERATIONS) {
    const expected = accepted.paths?.[path]?.[method];
    assert.ok(expected, `Falta operación aceptada: ${method} ${path}`);
    compare(published.paths?.[path]?.[method], expected, `${method} ${path}`);
  }
  return OPERATIONS.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [flag, source] = process.argv.slice(2);
  if (flag !== '--spec' || !source) {
    console.error('Uso: npm run contract:check -- --spec <OpenAPI publicado o exportado>');
    process.exitCode = 1;
  } else {
    try {
      const count = checkIdentityContract(JSON.parse(readFileSync(source, 'utf8')));
      console.log(`Contrato identity v2 compatible: ${count} operaciones y sus schemas.`);
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
