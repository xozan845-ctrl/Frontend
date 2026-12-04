# capability-resource · pantallas declarativas por capacidad

Motor genérico para verticales: una configuración declara endpoint, columnas,
campos y acciones; el componente pinta lista, formulario y acciones sin código
por rubro.

- `constants/resource-configs.ts`: registro de `agenda`, `lotes`, `contratos`,
  `suscripciones`, `mesas`, `comandas` y `liquidaciones`.
- `state/capability-resource`: carga filas/opciones y ejecuta altas/acciones.
- `components/resource-form`: formulario dinámico (texto, fecha, select, JSON).
- `pages/capability-resource`: contenedor que recibe `configId` por ruta.

Añadir una capacidad nueva = registrar su feature + una entrada en
`CAPABILITY_RESOURCES` y su módulo en el sidebar.
