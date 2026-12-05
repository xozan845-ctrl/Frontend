import { adaptAttributeSchemaFromBackend } from './company-attribute.adapter';

describe('company-attribute.contract', () => {
  it('debe normalizar ItemSchemaResponseDto con envelope data', () => {
    const schema = adaptAttributeSchemaFromBackend({
      data: {
        id: 'a-1',
        empresa_id: 'e-1',
        tipo: 'producto',
        categoria: 'General',
        esquema: { type: 'object', properties: { color: { type: 'string' } } },
        version: 1,
        activo: true,
      },
      meta: { requestId: 'r-1' },
    });

    expect(schema?.category).toBe('General');
    expect(schema?.fields).toHaveLength(1);
  });
});
