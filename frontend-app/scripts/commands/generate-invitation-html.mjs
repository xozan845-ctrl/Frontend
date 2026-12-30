#!/usr/bin/env node
/**
 * Genera `dist/frontend-app/browser/invitacion.html` (crear tienda) y
 * `incorporacion.html` (personal) a partir del `index.html` compilado.
 *
 * WhatsApp (y otros crawlers) no ejecutan JavaScript: leen el HTML que sirve
 * Firebase Hosting. Como la SPA reescribe todas las rutas a `index.html`, una
 * invitación compartida mostraba el hardware genérico del sitio y la URL cruda.
 * Estos archivos conservan el mismo shell de Angular pero con metadatos Open
 * Graph propios de cada invitación; `firebase.json` los sirve en
 * `/crear-tienda/**` y `/incorporacion/**`.
 *
 * Uso: `npm run build` (se ejecuta como `postbuild`).
 */
import { readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PUBLIC_ORIGIN = (
  process.env.FRONTEND_URL ?? 'https://kb-coleccion-internacional-ni.web.app'
).replace(/\/+$/, '');

const SITE_NAME = 'Quantum Store';
const INVITATION_TITLE = 'Invitación de vendedor | Quantum Store';
const OG_TITLE = 'Tu tienda te espera';
const OG_DESCRIPTION = 'Acepta la invitación y empieza a vender con tu propia tienda.';
const OG_IMAGE = 'og-invitacion.png';
const OG_IMAGE_ALT = 'Invitación de vendedor';

const INCORPORATION_TITLE = 'Invitación de equipo | Quantum Store';
const INCORPORATION_OG_TITLE = 'Invitación para unirte a un equipo';
const INCORPORATION_OG_DESCRIPTION =
  'Abre tu invitación para ver la empresa, el rol y crear tu cuenta.';
const INCORPORATION_OG_IMAGE = 'og-incorporacion.png';
const INCORPORATION_OG_IMAGE_ALT = 'Invitación de equipo';

function buildInvitationShell(indexHtml, origin, config) {
  const base = origin.replace(/\/+$/, '');
  const image = `${base}/${config.image}`;

  let html = indexHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${config.title}</title>`)
    .replace(/<meta\b[^>]*\b(?:property|name)="(?:og:[^"]+|twitter:[^"]+|robots)"[^>]*>\s*/gi, '');

  const tags = [
    '<meta name="robots" content="noindex, nofollow" />',
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:title" content="${config.ogTitle}" />`,
    `<meta property="og:description" content="${config.description}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:alt" content="${config.imageAlt} — ${SITE_NAME}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:locale" content="es_NI" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${config.ogTitle}" />`,
    `<meta name="twitter:description" content="${config.description}" />`,
    `<meta name="twitter:image" content="${image}" />`,
  ].join('\n    ');

  html = html.replace(/<\/head>/i, `    ${tags}\n  </head>`);

  if (!html.includes('<app-root>')) {
    throw new Error('El index compilado no contiene <app-root>.');
  }
  return html;
}

/**
 * Sustituye el título y los metadatos sociales del shell compilado para el
 * enlace público de creación de tienda. Exportada para probarla sin tocar el
 * sistema de archivos.
 */
export function buildInvitationHtml(indexHtml, origin = PUBLIC_ORIGIN) {
  return buildInvitationShell(indexHtml, origin, {
    title: INVITATION_TITLE,
    ogTitle: OG_TITLE,
    description: OG_DESCRIPTION,
    image: OG_IMAGE,
    imageAlt: OG_IMAGE_ALT,
  });
}

/** Igual que `buildInvitationHtml`, pero para invitaciones de personal. */
export function buildIncorporationHtml(indexHtml, origin = PUBLIC_ORIGIN) {
  return buildInvitationShell(indexHtml, origin, {
    title: INCORPORATION_TITLE,
    ogTitle: INCORPORATION_OG_TITLE,
    description: INCORPORATION_OG_DESCRIPTION,
    image: INCORPORATION_OG_IMAGE,
    imageAlt: INCORPORATION_OG_IMAGE_ALT,
  });
}

async function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
  const browserDir = join(root, 'dist/frontend-app/browser');
  const indexPath = join(browserDir, 'index.html');

  let indexHtml;
  try {
    indexHtml = await readFile(indexPath, 'utf8');
  } catch {
    console.error(
      'No se encontró el build compilado. Ejecuta `npm run build` antes de generar la invitación.',
    );
    throw new Error(`Falta ${indexPath}`);
  }

  const outputs = [
    {
      path: join(browserDir, 'invitacion.html'),
      html: buildInvitationHtml(indexHtml),
      image: OG_IMAGE,
    },
    {
      path: join(browserDir, 'incorporacion.html'),
      html: buildIncorporationHtml(indexHtml),
      image: INCORPORATION_OG_IMAGE,
    },
  ];

  for (const output of outputs) {
    await writeFile(output.path, output.html, 'utf8');
    const { size } = await stat(output.path);
    console.log(
      `Invitación HTML generada: ${output.path} (${Math.round(size / 1024)} KB, OG ${PUBLIC_ORIGIN}/${output.image})`,
    );
  }
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  await main();
}
