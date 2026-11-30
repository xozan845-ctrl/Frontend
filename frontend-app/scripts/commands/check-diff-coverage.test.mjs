import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLcov, parseUnifiedDiff, computeDiffCoverage } from './check-diff-coverage.mjs';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

test('compara el prefijo del repo con LCOV relativo en Windows y Linux sin omitir líneas', () => {
  for (const path of [
    'src/app/a.service.ts',
    'src\\app\\a.service.ts',
    '/repo/frontend-app/src/app/a.service.ts',
  ]) {
    const changed = new Map([['frontend-app/src/app/a.service.ts', new Set([1, 2])]]);
    const lcov = parseLcov(`SF:${path}\nDA:1,1\nDA:2,0\nend_of_record`);
    const result = computeDiffCoverage({ changed, lcov, min: 80 });
    assert.equal(result.total, 2);
    assert.equal(result.percent, 50);
    assert.equal(result.pass, false);
  }
});

test('la CLI se ejecuta en esta plataforma y falla cuando no puede comparar el ref base', () => {
  const directory = mkdtempSync(join(tmpdir(), 'codex-diff-coverage-'));
  try {
    mkdirSync(join(directory, 'coverage/frontend-app'), { recursive: true });
    writeFileSync(
      join(directory, 'coverage/frontend-app/lcov.info'),
      'SF:src/app/a.ts\nDA:1,1\nend_of_record',
    );
    const result = spawnSync(
      process.execPath,
      [fileURLToPath(new URL('./check-diff-coverage.mjs', import.meta.url))],
      {
        cwd: directory,
        encoding: 'utf8',
        env: { ...process.env, DIFF_COVERAGE_BASE: 'refs/codex-missing-base' },
      },
    );
    assert.equal(result.status, 1);
    assert.match(result.stderr, /No se pudo obtener el diff/);
  } finally {
    assert.ok(resolve(directory).startsWith(resolve(tmpdir()) + sep + 'codex-diff-coverage-'));
    rmSync(directory, { recursive: true, force: true });
  }
});

const LCOV = [
  'SF:/repo/frontend-app/src/app/a.service.ts',
  'DA:1,1',
  'DA:2,0',
  'DA:3,2',
  'end_of_record',
].join('\n');

test('parseLcov mapea archivos y hits', () => {
  const lcov = parseLcov(LCOV);

  assert.equal(lcov.get('/repo/frontend-app/src/app/a.service.ts').get(2), 0);
  assert.equal(lcov.get('/repo/frontend-app/src/app/a.service.ts').get(3), 2);
});

test('parseUnifiedDiff extrae las líneas nuevas de cada hunk', () => {
  const diff = [
    'diff --git a/src/app/a.service.ts b/src/app/a.service.ts',
    '--- a/src/app/a.service.ts',
    '+++ b/src/app/a.service.ts',
    '@@ -1,0 +1,2 @@',
    '+linea nueva',
    '+otra',
  ].join('\n');

  assert.deepEqual([...parseUnifiedDiff(diff).get('src/app/a.service.ts')], [1, 2]);
});

test('computeDiffCoverage falla cuando una línea cambiada no está cubierta', () => {
  const changed = new Map([['src/app/a.service.ts', new Set([1, 2])]]);
  const result = computeDiffCoverage({ changed, lcov: parseLcov(LCOV), min: 80 });

  assert.equal(result.total, 2);
  assert.equal(result.covered, 1);
  assert.equal(result.pass, false);
  assert.deepEqual(result.missing, ['src/app/a.service.ts:2']);
});

test('computeDiffCoverage ignora archivos y líneas no instrumentadas', () => {
  const changed = new Map([
    ['src/app/modelo.ts', new Set([1])],
    ['src/app/a.service.ts', new Set([1, 99])],
  ]);
  const result = computeDiffCoverage({ changed, lcov: parseLcov(LCOV), min: 80 });

  assert.equal(result.total, 1);
  assert.equal(result.pass, true);
});
