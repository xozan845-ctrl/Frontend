# Contrato de identidad Core Engine v2

`identity-v2.openapi.json` es una copia íntegra del export de
`docs/openapi/identity-service/public.openapi.json` de Core Engine, commit
`5c6bd901b6e22280f7753570f8cb40db881582b0` (rama `develop`), consultado
el 2026-11-30. Es un contrato exportado del repositorio; todavía no constituye
evidencia del contrato desplegado en stage ni un fixture de respuesta real.

`npm run contract:check -- --spec <export>` compara las nueve operaciones del
plan y sus referencias transitivas contra esta copia. Falla si falta una ruta,
cambia un body, una respuesta o un schema dependiente. Requiere un export
explícito para evitar validar silenciosamente la copia contra sí misma.
Los autotests prueban también incompatibilidades deliberadas.

`ManifiestoEmpresaResponseDto` mantiene `config` como objeto libre. Ese JSON
no describe una pantalla. El renderer acepta exclusivamente el formato explícito
documentado en [ui-schema-v1.md](./ui-schema-v1.md); actualmente es una propuesta
del consumidor y se muestra en lectura. Su publicación por el proveedor y su
aceptación en stage siguen pendientes. Un pack sin `ui` permanece opaco.

El comando también valida los dos fixtures de manifiesto contra los campos,
tipos y referencias del OpenAPI aceptado, antes de comparar el export externo.
La suite `test:engine` comprueba que un fixture incompatible falla. El listado
de negocios del export actual declara elementos `object` sin propiedades;
el adapter valida un contrato más estricto y se requiere confirmarlo con una
respuesta de stage. No se interpreta ese hueco del export como aceptación.

Los fixtures retail/farmacia se capturaron en pruebas HTTP locales con PostgreSQL
antes de excluir el backend del alcance. No son evidencia de stage. No se
modifica, publica ni promueve Core Engine en este trabajo.
