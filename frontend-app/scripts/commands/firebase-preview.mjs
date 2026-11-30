import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const site = 'kb-coleccion-internacional-ni';

export function normalizeStageApi(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('Falta una URL HTTPS de gateway de stage con prefijo /api/v2.');
  }
  url.pathname = url.pathname.replace(/\/+$/, '');
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.href.includes('?') ||
    url.href.includes('#') ||
    !url.pathname.endsWith('/api/v2')
  )
    throw new Error('El gateway de stage debe usar HTTPS y /api/v2, sin credenciales ni query.');
  return url.toString();
}

/** Modifica solo config.json en la copia del artefacto, nunca el source ni sus bundles. */
export function configurePreview(artifactDirectory, apiUrl) {
  const api = normalizeStageApi(apiUrl);
  const directory = resolve(artifactDirectory);
  if (!readFileSync(resolve(directory, 'index.html'), 'utf8').includes('<app-root'))
    throw new Error('El artefacto no contiene el shell Angular.');
  const manifest = JSON.parse(readFileSync(resolve(directory, 'ngsw.json'), 'utf8'));
  if (
    !manifest.hashTable ||
    typeof manifest.hashTable !== 'object' ||
    Array.isArray(manifest.hashTable)
  )
    throw new Error('Falta el manifiesto de producción del Service Worker.');
  if (Object.hasOwn(manifest.hashTable, '/config.json'))
    throw new Error('config.json debe quedar fuera del caché del Service Worker.');
  const configPath = resolve(directory, 'config.json');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  if (!config || typeof config !== 'object' || Array.isArray(config))
    throw new Error('La configuración de runtime no es un objeto.');
  writeFileSync(configPath, JSON.stringify({ ...config, apiUrl: api }, null, 2) + '\n');
}

/** Wire format de firebase-tools 15.37.0; solo admite el canal de este PR y sitio. */
export function previewUrl(deployment, pullRequest) {
  if (!Number.isSafeInteger(pullRequest) || pullRequest < 1)
    throw new Error('El canal requiere un número de PR válido.');
  const channel = deployment?.result?.[site];
  if (deployment?.status !== 'success' || channel?.site !== site)
    throw new Error('Firebase no confirmó el despliegue del sitio esperado.');
  let url;
  try {
    url = new URL(channel.url);
  } catch {
    throw new Error('Firebase no devolvió una URL de preview válida.');
  }
  const hostname = new RegExp(`^${site}--pr-${pullRequest}-[a-z0-9]+\\.web\\.app$`);
  if (
    url.protocol !== 'https:' ||
    !hostname.test(url.hostname) ||
    url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/'
  )
    throw new Error('La URL no pertenece al canal temporal esperado.');
  return url.origin;
}

function main() {
  const [command, ...arguments_] = process.argv.slice(2);
  if (command === 'configure' && arguments_.length === 0) {
    configurePreview('dist/frontend-app/browser', process.env.FRONTEND_PREVIEW_API_URL);
    console.log('Gateway de stage configurado en la copia del artefacto.');
  } else if (command === 'url' && arguments_.length === 2) {
    console.log(previewUrl(JSON.parse(readFileSync(arguments_[0], 'utf8')), Number(arguments_[1])));
  } else {
    throw new Error('Uso: firebase-preview.mjs configure | url <resultado.json> <numero-pr>');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'No se pudo preparar la preview.');
    process.exitCode = 1;
  }
}
