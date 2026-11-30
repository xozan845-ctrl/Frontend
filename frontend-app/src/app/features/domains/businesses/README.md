# businesses — contexto operativo del negocio

Modelos puros y adapters de identidad v2. Empresa es el tenant fiscal, Negocio
su unidad operativa y Tienda un canal; ninguno de sus identificadores se infiere
de otro. Los DTOs se validan antes de entrar al dominio. Vertical y pack son
metadatos: los consumidores operan con features/capacidades del manifiesto.

Las respuestas deben conservar identificadores UUID, pack/version coherentes,
estados y permisos tipados. Los manifiestos rechazan features sin capacidad
activa. Configuración libre se conserva como JSON validado; no se interpreta
como código ni pantalla. `BusinessContextStore` comprueba que el manifiesto
coincide con la empresa, negocio y pack seleccionados antes de habilitar módulos.

`BusinessSetupStore` consulta verticales y packs/versiones; crea empresa y
negocio principal con una sola operación o un negocio adicional mediante su
endpoint propio. Las mutaciones de alta usan `exhaustMap` y las rotaciones de
sesión `concatMap`; las consultas usan `switchMap` para descartar lecturas tardías.
`BusinessManagementStore` lista los negocios sin confundirlos con tiendas.

El backend está excluido de este trabajo. Los fixtures locales y OpenAPI
versionado no prueban stage. Ver ADR-86 y `docs/contracts/` para los límites de
aceptación y el formato explícito de presentación en lectura.
