# Flowshot en Windows (PowerShell)

Guía de instalación y uso adaptada a Windows. Los comandos `sudo apt ...` de la
guía original **no existen en Windows**: se sustituyen por `winget` (o Chocolatey)
y por el instalador de Playwright.

## 1. Requisitos

Abre **PowerShell** o **Windows Terminal** y comprueba Node.js y npm:

```powershell
node --version
npm --version
```

Se recomienda **Node.js 22 o superior**. Si no está instalado:

```powershell
winget install --id OpenJS.NodeJS.LTS -e --source winget
winget install --id Git.Git -e --source winget
```

Cierra y vuelve a abrir la terminal para que se actualice el `PATH`.

Equivalencias con la guía Linux:

| Linux / Debian                                                     | Windows                                                            |
| ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `sudo apt update` + `sudo apt install -y git curl build-essential` | `winget install --id Git.Git -e --source winget`                   |
| Instalar Node.js con apt                                           | `winget install --id OpenJS.NodeJS.LTS -e --source winget`         |
| `npx playwright install --with-deps chromium`                      | `npx playwright install chromium` (`--with-deps` es solo de Linux) |
| `make ...`                                                         | scripts de `package.json` (`npm run ...`)                          |
| Separador `&&`                                                     | `;` en Windows PowerShell 5.1 (`&&` solo en PowerShell 7+)         |

Si necesitas compilar módulos nativos, instala las herramientas de compilación:

```powershell
winget install --id Microsoft.VisualStudio.2022.BuildTools -e --source winget
```

## 2. Instalar Flowshot

Trabaja desde la raíz de la aplicación (`frontend-app/`). No hace falta clonar el
repositorio de Flowshot salvo que quieras contribuir en él; la forma recomendada
es instalarlo como dependencia de desarrollo:

```powershell
cd C:\Users\User\Downloads\Frontend\frontend-app
npm install -D flowshot playwright
```

En este proyecto `playwright` se fijó a `1.64.1` para alinearlo con
`@playwright/test` (que ya estaba en el `package.json`). Así se evita descargar
dos versiones distintas de Chromium:

```powershell
npm install -D flowshot playwright@1.64.1
```

Si prefieres clonar el fuente (opcional):

```powershell
git clone https://github.com/thingnoy/flowshot.git
cd flowshot
npm install
```

## 3. Instalar Chromium

```powershell
npx playwright install chromium
```

En Windows **no** se usa `--with-deps`: ese flag instala dependencias del sistema
con `apt-get` y solo aplica a Linux. Los navegadores se guardan en
`%LOCALAPPDATA%\ms-playwright`.

Si el disco `C:` está lleno, puedes redirigir la descarga a otra unidad:

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = 'D:\ms-playwright'
npx playwright install chromium
```

## 4. Inicializar y configurar

```powershell
npx flowshot init
```

Genera `flowshot.config.json`. La configuración incluida en este proyecto es el
resultado del crawl sobre `http://localhost:4200` (8 rutas) y apunta a las
capturas generadas en `.flowshot/crawl-snapshots/`:

```json
{
  "snapshotDir": ".flowshot/crawl-snapshots",
  "testResultsDir": "test-results",
  "platform": "linux",
  "filePattern": "{screen}-{view}-{platform}",
  "views": ["desktop"],
  "outDir": ".flowshot",
  "flows": [
    {
      "name": "[Desktop] Main Navigation",
      "steps": [
        { "screen": "home", "label": "Home", "path": "/" },
        { "screen": "plans", "label": "Plans", "path": "/plans" },
        { "screen": "ia", "label": "Ia", "path": "/ia" }
      ]
    }
  ]
}
```

Puntos importantes para Windows:

- `npx flowshot crawl --write` reemplaza los `flows` y nombra las capturas con el
  `platform` de la config. Como las baselines versionadas del repo terminan en
  `-chromium-linux.png`, se fija `"platform": "linux"` y se declara
  `filePattern` de forma explícita: así Flowshot no lo sobrescribe con
  `process.platform` (`win32`) al detectar `playwright.config.ts`.
- Las capturas del crawl se movieron a `.flowshot/crawl-snapshots/` (ignorado
  por Git) para no mezclarlas con las baselines de `e2e/`.
- Para el informe de regresión visual, cambia `snapshotDir` a
  `e2e/glass.visual.spec.ts-snapshots`, `views` a `["chromium"]`, `filePattern` a
  `{screen}-{project}-{platform}` y `platform` a `win32` si generas baselines en
  Windows:

  ```powershell
  npx playwright test e2e/glass.visual.spec.ts --project=chromium --update-snapshots
  ```

## 5. Capturar rutas y generar el informe

Esta app corre en el puerto **4200** (no 3000). En una terminal:

```powershell
npm start
```

En otra terminal, con la app levantada:

```powershell
npx flowshot crawl --url http://localhost:4200 --max-pages 30 --max-depth 3 --write
```

Después genera el informe:

```powershell
npx flowshot
npx flowshot report --open
```

El resultado es `/.flowshot/report.html`, un HTML autocontenido que se puede
abrir sin servidor. Ese directorio está ignorado por Git.

En Windows, `npx flowshot` y `npx flowshot report --open` lanzan el navegador con
`start` y pueden no devolver el prompt: el HTML ya está listo cuando aparece el
mensaje `✅ Report generated`.

Para revisar diferencias visuales (flujo recomendado del proyecto):

```powershell
npx playwright test e2e/glass.visual.spec.ts --project=chromium --update-snapshots
npx playwright test e2e/glass.visual.spec.ts --project=chromium
npx flowshot report --open
```

En CI, para un informe portable con imágenes incrustadas:

```powershell
npx flowshot report --collect --inline
```

## 6. Limitaciones de Flowshot

| Característica                               | Flowshot                     |
| -------------------------------------------- | ---------------------------- |
| Rutas conectadas visualmente                 | Sí                           |
| Capturas de pantalla                         | Sí                           |
| Comparación visual                           | Sí                           |
| Detección automática de enlaces              | Sí (`crawl`)                 |
| Historial completo de releases               | No integrado                 |
| Comparación arbitraria entre v1.0.0 y v1.1.0 | Requiere organizar baselines |
| Gestión de múltiples proyectos               | No es su objetivo principal  |

Es un proyecto pequeño: conviene probarlo aquí, en una rama, antes de adoptarlo
como infraestructura permanente.

## 7. Presentar el flujo antes de publicar un PR

La regla [`R-IA-7`](./rules/ai/01-contribuciones.md) exige presentar al programador
un flujo Flowshot de antes y después para cada cambio de una IA, antes de
publicarlo en un PR. Cada PR incluye el informe completo adjunto o enlazado,
además de una vista previa para el revisor. También aplica a cambios de lógica,
CI y documentación.

Para un cambio de interfaz o navegación:

1. Ejecuta la base inmediata y la versión propuesta en checkouts separados.
   Conserva las revisiones comparadas y usa los mismos fixtures, viewport y tema.
2. Recorre la aplicación en el navegador. Guarda las capturas de ambas versiones
   en una subcarpeta de `.flowshot/`, sin modificar las baselines de `e2e/`.
3. Define dos flujos en una configuración propia: **Antes** y **Después**.
   Cada `step` identifica una captura real, una acción y la ruta resultante.
   Incluye los recorridos y estados que cambian, aunque tengan distinto número
   de pasos. Usa `filePattern` explícito para resolver los nombres de captura.
4. Desde la carpeta de esa configuración ejecuta:

   ```powershell
   npx --no-install flowshot report --inline
   ```

5. Abre el HTML generado y comprueba las imágenes y la navegación. Presenta ese
   informe al programador antes de publicar el cambio en el PR.
6. Publica el HTML o un ZIP como adjunto de GitHub, o súbelo como artefacto de
   Actions o a un alojamiento accesible. Incluye en la descripción del PR el
   enlace al informe, al artefacto o al comentario que lo adjunta y añade
   capturas de antes y después visibles. Comprueba la descarga y apertura con
   permisos de revisor. Una ruta local o comandos para regenerar el informe no
   sustituyen su entrega; la reproducción es complementaria.
7. Registra base/cabeza y condiciones de captura. Actualiza informe, vistas
   previas y enlaces para cada cambio de propuesta antes de publicarlo. Mantén
   el archivo accesible durante la revisión y repón artefactos que caduquen.

GitHub permite adjuntar archivos desde el editor de comentarios; consulta sus
[formatos y límites de adjuntos](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files).
Los artefactos de Actions requieren sesión en GitHub y acceso de lectura al
repositorio; consulta su [descarga y retención](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts).
Para informes alojados, facilita el enlace de descarga del HTML portable si el
servicio no lo ejecuta como una página. Usa datos de prueba aptos para el nivel
de visibilidad del repositorio y del alojamiento.

Para cambios sin interfaz, captura diagramas técnicos o documentales del flujo
anterior y propuesto y conéctalos en Flowshot. Identifica su naturaleza y el
motivo por el que no hay capturas de la aplicación. Una maqueta o un diagrama
técnico no demuestra un cambio visual de la página.

No ejecutes `--update-snapshots` para aceptar diferencias con el único fin de
generar el reporte. Los informes son evidencia para revisión; las baselines y
los gates de tests siguen su proceso de aceptación independiente. Si cambia la
propuesta, actualiza el informe antes de publicar la actualización del PR.
