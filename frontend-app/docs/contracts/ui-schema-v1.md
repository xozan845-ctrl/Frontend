# Configuración de presentación v1

Estado: propuesta local del consumidor. El OpenAPI del proveedor todavía declara
`config` libre; este documento no afirma que el backend publique un schema de UI.
La aplicación muestra las configuraciones compatibles en lectura, sin persistir
valores ni inventar endpoints o workflows.

```json
{
  "ui": {
    "schema_version": 1,
    "forms": [
      {
        "id": "item",
        "feature_key": "catalogo.items",
        "title": "Información del artículo",
        "fields": [
          {
            "key": "nombre",
            "label": "Nombre",
            "type": "text",
            "required": true,
            "max_length": 120
          },
          { "key": "cantidad", "label": "Cantidad", "type": "number", "min": 0 },
          {
            "key": "estado",
            "label": "Estado",
            "type": "select",
            "options": ["Disponible", "Agotado"]
          }
        ]
      }
    ]
  }
}
```

Solo se admiten `text`, `number`, `boolean`, `date` y `select`. El orden es el de
los arrays. Cada formulario requiere un feature disponible con permiso efectivo.
Los límites son 20 formularios, 50 campos por formulario y 100 opciones por campo;
identificadores únicos, etiquetas de hasta 120 caracteres y límites numéricos finitos.
Se rechazan propiedades desconocidas, nombres reservados y validaciones incoherentes.

Sin `ui`, no se interpreta el JSON. Una versión futura o estructura inválida
produce advertencia y telemetría sin romper los módulos compatibles. Las etiquetas
se interpolan como texto; no se usa HTML, JavaScript ni imports procedentes del
servidor. `SchemaFormComponent` reutiliza los primitivos de formulario de Glass.
Los módulos conservan sus tablas, filtros, KPIs y acciones locales; este formato
no pretende describir pantallas arbitrarias ni sustituir el JSON Schema de ítems.

Para habilitar edición real se requiere publicar el contrato versionado,
conectar un caso de uso local permitido y validar su operación en stage. Una
capacidad nueva sigue necesitando código Angular y su entrada en el registro.
