# Acceso público al gateway v2 (ADR-85)

Core Engine retiró `/api-proxy` y Basic Auth (su ADR-0005 y R-GW-8).
El navegador llama directamente a `https://api.kbcoleccion.com/api/v2`.
El interceptor añade `Authorization: Bearer` a las operaciones autenticadas.
El gateway valida JWT y deriva el contexto; la API y RLS autorizan cada operación.

## Configuración

`public/config.json` y `environment.prod.ts` usan como valor público por defecto
`https://api.kbcoleccion.com/api/v2`; desarrollo usa
`http://localhost:8080/api/v2`. Preview debe sustituir `apiUrl` por el gateway
de stage validado. No incluir Basic, API keys ni tokens en esta configuración.
`aiScraperUrl` sigue apuntando al backend independiente de IA y conserva su versión.

El gateway debe permitir el origen de Frontend en CORS. La privacidad de stage
se configura en el perímetro externo, según la operación de Core Engine.
No agregar rewrites a microservicios ni recuperar `/api-proxy` en Angular.

## Contrato y aceptación

El contrato de identidad exportado está en
[`contracts/`](./contracts/README.md). Para compararlo con un export nuevo:

```powershell
npm run contract:check -- --spec C:\ruta\core-engine\docs\openapi\identity-service\public.openapi.json
```

Antes de promover, verificar contra stage login, refresh, negocios accesibles,
cambio de negocio y manifiestos de dos negocios de la misma empresa.
Un mock E2E no constituye esa evidencia. El cambio de prefijo tampoco migra
automáticamente rutas o DTOs comerciales antiguos (por ejemplo, catálogo).

Si stage falla, retener la promoción y restaurar el artefacto anterior; no
intentar fallback automático a v1 con la misma sesión.
