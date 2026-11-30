# Workspace de aplicación

Compone los workspaces por rol y el selector `/app/contexto`. La navegación se
proyecta desde el registro local, el manifiesto validado y los permisos efectivos.
Las rutas siguen siendo lazy y solo cargan componentes Angular conocidos.

`WorkspaceNavigationStore` comparte esa proyección con empresa, tienda y el
selector de negocio. `BusinessContextStore` mantiene la sesión operativa; no se
deduce de una tienda ni se selecciona modificando un identificador local.
