# 01 — Contribuciones de IA

Asegura que los agentes de IA no diluyan, ignoren ni rompan el diseño por
contratos y reglas del proyecto.

| ID     | Regla                                                                                                                                                                                                                                                                                                                                                        |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R-IA-1 | **Lectura de contexto obligatoria**: antes de proponer o aplicar cambios, la IA mapea el estado leyendo `docs/rules/README.md`. Si va a tocar código, lee las áreas relevantes (`architecture/`, `ui/`, `security/`, `test/`) y se apoya en `_meta/AUDIT.md` para conocer las deudas abiertas.                                                               |
| R-IA-2 | **Uso adecuado de herramientas**: la IA respeta sus instrucciones y usa las herramientas nativas de edición/búsqueda en lugar de `cat`, `sed` o scripts que reescriben archivos a ciegas. Prohibido manipular archivos sin revisar el resultado.                                                                                                             |
| R-IA-3 | **Atomicidad y Git estricto**: la IA está sujeta al estándar de [`../git/`](../git/README.md). Cada hallazgo u objetivo es un commit atómico con Conventional Commits en español citando el ID de regla (`fix(cart): corregir total con cupon (R-U-9)`). Nada de "arreglé varias cosas".                                                                     |
| R-IA-4 | **Sin pases libres**: todo código emitido por IA se somete a la verificación (`R-GC-5`) y a los gates (`G-*`). Debe aportar tests que asienten el requisito real (R0), no su propia implementación, y no puede bajar la cobertura (`R-COV-1`).                                                                                                               |
| R-IA-5 | **PRs como entregable final**: la IA no commitea directo a `main`; su trabajo vive en una rama semántica (`R-GB-2`) y se entrega por PR con el [`CHECKLIST`](../_meta/CHECKLIST.md) marcado y tablas reales de evidencia (comandos y salidas).                                                                                                               |
| R-IA-6 | **Refactorizaciones consensuadas**: si la IA detecta una mejora estructural ajena al task, la registra como deuda en `_meta/AUDIT.md`; prohibidos los refactors silenciosos u "oportunistas" no solicitados que ensucian el PR.                                                                                                                              |
| R-IA-7 | **Cada PR con su informe Flowshot**: antes de publicar un cambio, la IA presenta al programador su flujo de antes y después. Cada PR se publica con el informe Flowshot adjunto o con un enlace directo accesible al revisor desde su descripción, también al actualizarlo. Las rutas locales y las instrucciones para regenerarlo no sustituyen el informe. |

## Evidencia previa al PR (`R-IA-7`)

1. Compara la base inmediata del cambio con su versión propuesta. Identifica
   ambas revisiones y el alcance; en PRs apilados, compara cada cabeza con su
   propia base, sin atribuirle cambios de otros PRs.
2. Si cambia la interfaz o la navegación, ejecuta ambas versiones y captura
   **pantallas reales de la aplicación**. Conecta las capturas en Flowshot según
   el recorrido del usuario e indica la acción y la ruta de cada paso. Incluye
   los estados visibles afectados. Un esquema de cajas o una maqueta no
   sustituye las capturas de la página.
3. Si el cambio solo afecta lógica, contratos, configuración, CI o documentación,
   presenta el flujo de comportamiento o trabajo antes y después en Flowshot.
   Rotúlalo como diagrama técnico o documental y explica que no hay cambio
   visual en la aplicación; no inventes pantallas para representarlo.
4. Identifica los datos de prueba, viewport, tema y condiciones de captura.
   Usa condiciones equivalentes entre versiones, omite secretos y datos
   personales, y distingue fixtures locales de evidencia de un entorno real.
5. Genera un informe HTML portable (`npx flowshot report --inline`), comprueba
   que cargan las imágenes y los recorridos y **preséntalo al programador antes
   de publicar el PR**. Si el informe falta o no representa el cambio, completa
   la evidencia antes de publicar.
6. **Publica cada PR con su informe**: adjunta el HTML portable o un ZIP que lo
   contenga, o enlaza un artefacto de Actions o un alojamiento del informe. La
   descripción del PR debe contener el enlace directo al archivo, al artefacto
   o al comentario que lo adjunta. Comprueba que el revisor puede descargarlo y
   abrirlo con sus permisos del repositorio. Una ruta del equipo del autor, un
   informe mencionado sin acceso o instrucciones para regenerarlo no cumplen
   esta regla. Los comandos de reproducción son información complementaria.
7. Añade una vista previa de antes y después visible en la descripción o un
   comentario enlazado: capturas reales para UI/navegación, o diagramas
   identificados para cambios sin interfaz. No basta enlazar solo las imágenes;
   el informe Flowshot completo también debe estar disponible.
8. Registra la base y cabeza comparadas y las condiciones de captura. Si cambia
   la propuesta, actualiza el informe, las vistas previas y sus enlaces antes
   de publicar la actualización del PR. Identifica la versión vigente y conserva
   acceso durante la revisión; si caduca un artefacto, repón el informe antes
   de continuar la revisión. No versiones capturas generadas como baselines de
   pruebas ni las aceptes automáticamente para producir el informe.

La guía operativa está en [`../../flowshot-windows.md`](../../flowshot-windows.md).
Esta revisión complementa los tests y la aprobación exigida por `R-PR-6`;
el informe no sustituye ninguno de esos gates.

## Verificación

- El historial de la rama de la IA refleja un delta atómico (`git log --oneline`).
- En el PR aparece la tabla de "reglas consultadas".
- El programador recibió el informe antes de publicar el cambio; cada PR tiene
  un adjunto o enlace funcional al Flowshot completo, una vista previa y las
  revisiones comparadas. El revisor comprobó el acceso (`R-IA-7`).
- `npm run build` y `npm test` son exigibles en todos sus PRs (`R-GC-5`).
