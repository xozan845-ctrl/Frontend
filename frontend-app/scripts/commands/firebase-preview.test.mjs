import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { configurePreview, normalizeStageApi, previewUrl } from './firebase-preview.mjs';

const site = 'kb-coleccion-internacional-ni';
const result = (url = `https://${site}--pr-480-abc123.web.app`) => ({
  status: 'success',
  result: { [site]: { site, url } },
});

test('debe aceptar el gateway v2 cuando la URL pública de stage es válida', () => {
  assert.equal(
    normalizeStageApi('https://stage.example.invalid/api/v2/'),
    'https://stage.example.invalid/api/v2',
  );
});
for (const [name, url] of Object.entries({
  v1: 'https://stage.example.invalid/api/v1',
  http: 'http://stage.example.invalid/api/v2',
  credentials: 'https://user:password@stage.example.invalid/api/v2',
  query: 'https://stage.example.invalid/api/v2?token=example',
  fragment: 'https://stage.example.invalid/api/v2#session',
  missing: '',
}))
  test(`debe rechazar la configuración cuando contiene ${name}`, () => {
    assert.throws(() => normalizeStageApi(url), /HTTPS/);
  });

function withArtifact(action) {
  const parent = realpathSync(tmpdir());
  const directory = mkdtempSync(join(parent, 'firebase-preview-'));
  try {
    writeFileSync(join(directory, 'index.html'), '<app-root></app-root>');
    writeFileSync(join(directory, 'main.js'), 'immutable-bundle');
    writeFileSync(
      join(directory, 'ngsw.json'),
      JSON.stringify({ hashTable: { '/main.js': 'hash' } }),
    );
    writeFileSync(
      join(directory, 'config.json'),
      JSON.stringify({ apiUrl: 'old', aiScraperUrl: '' }),
    );
    action(directory);
  } finally {
    assert.equal(dirname(resolve(directory)), parent);
    assert.ok(basename(directory).startsWith('firebase-preview-'));
    rmSync(directory, { recursive: true, force: true });
  }
}

test('debe conservar los bundles y el manifiesto cuando configura el runtime del artefacto', () => {
  withArtifact((directory) => {
    const manifest = readFileSync(join(directory, 'ngsw.json'), 'utf8');
    configurePreview(directory, 'https://stage.example.invalid/api/v2');
    assert.deepEqual(JSON.parse(readFileSync(join(directory, 'config.json'), 'utf8')), {
      apiUrl: 'https://stage.example.invalid/api/v2',
      aiScraperUrl: '',
    });
    assert.equal(readFileSync(join(directory, 'main.js'), 'utf8'), 'immutable-bundle');
    assert.equal(readFileSync(join(directory, 'ngsw.json'), 'utf8'), manifest);
  });
});
test('debe fallar antes de escribir cuando config.json participa en el caché del Service Worker', () => {
  withArtifact((directory) => {
    writeFileSync(
      join(directory, 'ngsw.json'),
      JSON.stringify({ hashTable: { '/config.json': 'hash' } }),
    );
    assert.throws(
      () => configurePreview(directory, 'https://stage.example.invalid/api/v2'),
      /caché/,
    );
    assert.equal(JSON.parse(readFileSync(join(directory, 'config.json'), 'utf8')).apiUrl, 'old');
  });
});
test('debe fallar cerrado cuando el artefacto no contiene un shell de producción válido', () => {
  withArtifact((directory) => {
    writeFileSync(join(directory, 'index.html'), 'invalid');
    assert.throws(
      () => configurePreview(directory, 'https://stage.example.invalid/api/v2'),
      /shell/,
    );
    writeFileSync(join(directory, 'index.html'), '<app-root>');
    writeFileSync(join(directory, 'ngsw.json'), '{}');
    assert.throws(
      () => configurePreview(directory, 'https://stage.example.invalid/api/v2'),
      /Service Worker/,
    );
    writeFileSync(join(directory, 'ngsw.json'), '{"hashTable":{}}');
    writeFileSync(join(directory, 'config.json'), '[]');
    assert.throws(
      () => configurePreview(directory, 'https://stage.example.invalid/api/v2'),
      /objeto/,
    );
  });
});
test('debe aceptar la respuesta CLI cuando confirma el sitio y canal del PR', () => {
  assert.equal(previewUrl(result(), 480), `https://${site}--pr-480-abc123.web.app`);
});
test('debe rechazar live, otros canales y URLs con datos de sesión cuando procesa la respuesta CLI', () => {
  for (const url of [
    `https://${site}.web.app`,
    `https://${site}--pr-479-abc123.web.app`,
    `https://${site}--pr-480-abc123.web.app.evil.invalid`,
    `https://${site}--pr-480-abc123.web.app?token=example`,
    `https://user:password@${site}--pr-480-abc123.web.app`,
    'invalid',
  ])
    assert.throws(() => previewUrl(result(url), 480));
  assert.throws(() => previewUrl(result(), 0), /número/);
  assert.throws(() => previewUrl({ status: 'error', result: {} }, 480), /confirmó/);
  assert.throws(() => previewUrl({ status: 'success', result: {} }, 480), /confirmó/);
});
