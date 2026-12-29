import { adaptConfiguracionFromBackend } from './configuracion.adapter';
import { CONFIGURACION_FIXTURE } from '../fixtures/configuracion.fixture';

describe('configuracion.contract', () => {
  it('normaliza el contrato real de configuración logística', () => {
    expect(adaptConfiguracionFromBackend({ ...CONFIGURACION_FIXTURE })).toMatchObject({
      companyId: 'empresa-demo',
      nombreOperacion: 'Operación Centro',
      horaCorte: '17:00',
      configurada: true,
    });
  });
});
