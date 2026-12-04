# workspace-navigation · navegación por capacidades

Store de aplicación que compone los grupos del sidebar a partir de:

- la sesión (`AuthStore`): workspace, rol y permisos delegados;
- el manifiesto (`CapabilitiesStore`): features activas del tenant/negocio;
- el registro estático de módulos (`core/workspace`): id, ruta e icono.

Las shells (`company`, `store`, `admin`, `logistics`) solo consumen señales
`companyGroups`, `storeGroups`, `platformGroups` y `logisticsGroups`; no
calculan derivados de dominio en la página (R-ST-3).
