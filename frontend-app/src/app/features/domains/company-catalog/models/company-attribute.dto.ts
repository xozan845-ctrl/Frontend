/** `ItemSchemaResponseDto` de item-service. */
export interface BackendAttributeSchemaDTO {
  id?: string | null;
  empresa_id?: string | null;
  empresaId?: string | null;
  tipo?: string | null;
  type?: string | null;
  categoria?: string | null;
  category?: string | null;
  esquema?: Record<string, unknown> | null;
  schema?: Record<string, unknown> | null;
  version?: number | string | null;
  activo?: boolean | null;
  active?: boolean | null;
}

/** Envoltura de listado de esquemas. */
export interface BackendAttributeSchemaPageDTO {
  data?: BackendAttributeSchemaDTO[] | null;
  items?: BackendAttributeSchemaDTO[] | null;
  results?: BackendAttributeSchemaDTO[] | null;
}
