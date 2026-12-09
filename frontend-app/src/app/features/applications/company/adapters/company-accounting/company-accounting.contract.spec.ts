import { adaptAccountFromBackend } from './company-accounting.adapter';

describe('company-accounting.contract', () => {
  it('debe normalizar la cuenta real de /finanzas/cuentas', () => {
    const account = adaptAccountFromBackend({
      codigo: '1101',
      nombre: 'Caja',
      tipo: 'ACTIVO',
      naturaleza: 'DEUDORA',
      nivel: 3,
      estado: 'activa',
    });

    expect(account?.code).toBe('1101');
    expect(account?.name).toBe('Caja');
  });
});
