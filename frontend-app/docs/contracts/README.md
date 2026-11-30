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
no describe una pantalla. La Fase 0 seguirá pendiente hasta publicar y probar
un esquema de UI versionado con tipos, validaciones y fallback definidos.
No interpretar `config` para construir formularios antes de ese acuerdo.
