import { parseFormConfiguration } from './schema-form.adapter';
const configuration = {
  ui: {
    schema_version: 1,
    forms: [
      {
        id: 'item',
        feature_key: 'catalogo.items',
        title: 'Artículo',
        fields: [{ key: 'nombre', label: 'Nombre', type: 'text', required: true }],
      },
    ],
  },
};
describe('form schema', () => {
  it('debe aceptar tipos permitidos cuando la versión es compatible', () =>
    expect(parseFormConfiguration(configuration).status).toBe('supported'));
  it('debe ignorar JSON libre cuando no declara contrato de UI', () =>
    expect(parseFormConfiguration({ fields: ['nombre'] }).status).toBe('absent'));
  it('debe conservar fallback cuando la versión es futura', () =>
    expect(parseFormConfiguration({ ui: { schema_version: 2, forms: [] } }).status).toBe(
      'unsupported',
    ));
  it.each(['script', 'html', 'iframe'])(
    'debe rechazar tipos ejecutables cuando llegan como %s',
    (type) => {
      const raw = structuredClone(configuration);
      raw.ui.forms[0].fields[0].type = type;
      expect(parseFormConfiguration(raw).status).toBe('invalid');
    },
  );
  it('debe rechazar un campo duplicado cuando no puede identificar su valor', () => {
    const raw = structuredClone(configuration);
    raw.ui.forms[0].fields.push({ ...raw.ui.forms[0].fields[0] });
    expect(parseFormConfiguration(raw).status).toBe('invalid');
  });
});
