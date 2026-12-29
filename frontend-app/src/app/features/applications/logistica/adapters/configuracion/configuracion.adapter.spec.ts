import { adaptConfiguracionFromBackend } from './configuracion.adapter';
import { CONFIGURACION_FIXTURE } from '../fixtures/configuracion.fixture';

describe('configuracion.adapter', () => {
  it('debe normalizar la configuración del backend', () => {
    expect(adaptConfiguracionFromBackend(CONFIGURACION_FIXTURE)).toEqual({
      companyId: 'empresa-demo',
      nombreOperacion: 'Operación Centro',
      telefonoContacto: '+505 8888 0000',
      correoContacto: 'ops@empresa.test',
      horaCorte: '17:00',
      permitirContraentrega: false,
      notificarIncidencias: true,
      configurada: true,
      updatedAt: '2026-10-22T10:00:00.000Z',
    });
  });

  it('debe tolerar defaults, camelCase y entradas inválidas', () => {
    expect(
      adaptConfiguracionFromBackend({
        empresaId: 'empresa-2',
        nombreOperacion: '',
        permitirContraentrega: true,
        notificarIncidencias: false,
      }),
    ).toMatchObject({
      companyId: 'empresa-2',
      nombreOperacion: 'Operación logística',
      permitirContraentrega: true,
      notificarIncidencias: false,
      configurada: false,
    });
    expect(adaptConfiguracionFromBackend(null)).toBeNull();
    expect(adaptConfiguracionFromBackend([])).toBeNull();
  });
});
