# capabilities · manifiesto multi-vertical

Dominio que traduce el modelo `vertical → pack → capacidades → features` de
Core Engine a estado de aplicación.

- `models/`: contratos puros del manifiesto y del catálogo de packs.
- `repositories/`: puertos (`CAPABILITY_MANIFEST_REPOSITORY`,
  `VERTICAL_PACK_REPOSITORY`).
- `services/`: adaptadores HTTP a `/empresas/:id/features`,
  `/empresas/:id/negocios/:id/features`, `/packs/verticales` y `/packs`.
- `state/capabilities`: `CapabilitiesStore`, única fuente para decidir qué
  módulos existen (`hasFeature`, `canView`).

Regla: el frontend **no** deduce capacidades por rol, tipo de empresa ni lista
hardcodeada. El backend devuelve el manifiesto; los permisos solo afinan la UX.
