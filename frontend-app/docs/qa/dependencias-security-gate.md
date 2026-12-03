# Dependencias del Security Gate

Fecha: 2026-12-03. Base: `main` (`412929a`).

## Problema y corrección

El Security Gate del PR #483 falló en `npm audit --audit-level=high`: la
instalación limpia de CI reportó 9 vulnerabilidades altas y 1 crítica,
incluidas dependencias transitivas de las herramientas de desarrollo.

- `cross-spawn` pasa de `7.0.6` a `7.1.2` dentro de la rama compatible 7.x.
- El override de `minimatch` pasa de `11.0.1` a `11.0.10` dentro de 11.x.
- `@isaacs/nonrecursive-glob-match`, dependencia de `minimatch`, pasa de
  `1.0.3` a `1.1.0` según el rango declarado por la versión corregida.

El lockfile se regenera con npm, sin editarlo a mano:

```powershell
npm update cross-spawn minimatch --package-lock-only --ignore-scripts
npm ci
npm audit --audit-level=high
npm ls cross-spawn minimatch --all
```

No se cambian umbrales de auditoría, workflows ni versiones mayores de las
dependencias. El cambio afecta herramientas de desarrollo; no introduce una
pantalla ni modifica la navegación de la aplicación.

## Evidencia para revisión

El PR de seguridad incorpora un informe Flowshot documental, con el flujo de
instalación y auditoría antes y después, enlace al HTML portable y vistas previas
adjuntas. La descripción del PR contiene resultados ejecutados y el estado de
CI para su cabeza. La aceptación exige auditoría sin vulnerabilidades altas o
críticas y las verificaciones de compatibilidad del repo.

Las alertas que motivan la actualización son
[GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m),
[GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) y
[GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4).
