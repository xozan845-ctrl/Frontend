import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkIdentityContract } from './check-identity-contract.mjs';

const spec = () =>
  JSON.parse(
    readFileSync(new URL('../../docs/contracts/identity-v2.openapi.json', import.meta.url), 'utf8'),
  );

test('debe aceptar el export cuando conserva las operaciones de identidad v2', () => {
  assert.equal(checkIdentityContract(spec()), 9);
});

test('debe detectar una ruta ausente cuando el proveedor cambia de versión', () => {
  const changed = spec();
  delete changed.paths['/api/v2/auth/negocios'];
  assert.throws(() => checkIdentityContract(changed), /Contrato distinto/);
});

test('debe detectar un DTO incompatible cuando cambia un schema referenciado', () => {
  const changed = spec();
  changed.components.schemas.ManifiestoEmpresaResponseDto.properties.pack.properties.version.type =
    'string';
  assert.throws(() => checkIdentityContract(changed), /Contrato distinto/);
});

test('debe detectar un body incompatible cuando cambia el cambio de negocio', () => {
  const changed = spec();
  changed.paths['/api/v2/auth/negocio-activo'].post.requestBody.content[
    'application/json'
  ].schema.required = ['negocio_id'];
  assert.throws(() => checkIdentityContract(changed), /Contrato distinto/);
});
