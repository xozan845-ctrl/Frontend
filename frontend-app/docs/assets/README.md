# Assets de documentación

## `og-image.html`, `og-invitacion.html` y `og-incorporacion.html`

Fuentes de [`public/og-image.png`](../../public/og-image.png) (sitio),
[`public/og-invitacion.png`](../../public/og-invitacion.png) (crear tienda) y
[`public/og-incorporacion.png`](../../public/og-incorporacion.png) (personal):
imágenes Open Graph de 1200 × 630. El [`SeoService`](../../src/app/core/services/seo.service.ts)
la publica como `og:image` y `twitter:image` en las páginas genéricas, y también
la restaura en `reset()`.

Regenerar tras editar el diseño:

```bash
npx playwright install chromium   # solo la primera vez
npm run og-image
```

El script `scripts/commands/generate-og-image.mjs` renderiza el HTML con Chromium a
`deviceScaleFactor: 1` y sobrescribe el PNG. Usa una pila de fuentes del sistema
(Helvetica/Arial/Liberation/DejaVu) para que el resultado no dependa de la red.

Notas de diseño:

- Fondo `#0a0a0a` con glow y rejilla sutil; acento `#0055ff` (tokens de marca).
- Zona segura: el contenido relevante vive dentro de los 96 px de padding.
- El wordmark y la tagline deben seguir legibles en previews pequeños.
