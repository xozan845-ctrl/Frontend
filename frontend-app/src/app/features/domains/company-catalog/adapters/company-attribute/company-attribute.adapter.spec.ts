import {
  adaptAttributeSchemaFromBackend,
  adaptAttributeSchemasFromBackend,
  attributeSchemaToPayload,
} from './company-attribute.adapter';
import {
  attributeFieldsFromSchema,
  attributeSchemaFromFields,
} from '../../models/company-attribute.model';

describe('company-attribute.adapter', () => {
  it('normaliza un esquema con propiedades y requeridos', () => {
    const schema = adaptAttributeSchemaFromBackend({
      data: {
        id: 'a-1',
        empresa_id: 'e-1',
        tipo: 'producto',
        categoria: 'Periféricos',
        version: 2,
        activo: true,
        esquema: {
          type: 'object',
          properties: {
            color: { type: 'string', title: 'Color' },
            stock: { type: 'number', title: 'Stock' },
            talla: { type: 'string', title: 'Talla', enum: ['S', 'M'] },
            activo: { type: 'boolean', title: 'Activo' },
          },
          required: ['color'],
        },
      },
    });

    expect(schema).toMatchObject({
      id: 'a-1',
      companyId: 'e-1',
      type: 'producto',
      category: 'Periféricos',
      version: 2,
    });
    expect(schema?.fields).toEqual([
      { key: 'color', label: 'Color', type: 'string', options: [], required: true },
      { key: 'stock', label: 'Stock', type: 'number', options: [], required: false },
      { key: 'talla', label: 'Talla', type: 'select', options: ['S', 'M'], required: false },
      { key: 'activo', label: 'Activo', type: 'boolean', options: [], required: false },
    ]);
  });

  it('descarta esquemas sin id o categoría y tolera listas corruptas', () => {
    expect(adaptAttributeSchemaFromBackend({ id: 'a-1' })).toBeNull();
    expect(adaptAttributeSchemasFromBackend({ data: [null, { id: 'a-2' }] })).toEqual([]);
  });

  it('convierte campos a JSON Schema y payload', () => {
    const fields = [
      {
        key: 'color',
        label: 'Color',
        type: 'select' as const,
        options: ['Negro', 'Blanco'],
        required: true,
      },
    ];
    expect(attributeSchemaFromFields(fields)).toEqual({
      type: 'object',
      properties: {
        color: { type: 'string', title: 'Color', enum: ['Negro', 'Blanco'] },
      },
      required: ['color'],
    });
    expect(
      attributeSchemaToPayload({ type: 'producto', category: ' Periféricos ', fields }),
    ).toEqual({
      tipo: 'producto',
      categoria: 'Periféricos',
      esquema: attributeSchemaFromFields(fields),
    });
    expect(attributeFieldsFromSchema(null)).toEqual([]);
  });
});
