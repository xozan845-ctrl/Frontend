import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { LoyaltyRedemptionStore } from './loyalty-redemption.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';

describe('LoyaltyRedemptionStore', () => {
  let repository: {
    list: ReturnType<typeof vi.fn>;
    options: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    action: ReturnType<typeof vi.fn>;
  };

  const setup = () => {
    repository = {
      list: vi.fn((endpoint: string) =>
        endpoint.includes('tarjetas')
          ? of([{ id: 't-1', codigo: 'T1', puntos: 100 }])
          : of([{ id: 'r-1', nombre: 'Café', puntos: 50 }]),
      ),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({ id: 'c-1' })),
      action: vi.fn(() => of({})),
    };
    TestBed.configureTestingModule({
      providers: [
        LoyaltyRedemptionStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repository },
      ],
    });
    return TestBed.inject(LoyaltyRedemptionStore);
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('carga tarjetas y recompensas', async () => {
    const store = setup();
    await store.load();

    expect(store.cards()).toEqual([{ id: 't-1', codigo: 'T1', puntos: 100 }]);
    expect(store.rewards()).toEqual([{ id: 'r-1', nombre: 'Café', puntos: 50 }]);
  });

  it('registra el canje con tarjeta, recompensa y cantidad', async () => {
    const store = setup();
    await store.load();

    await expect(store.redeem('t-1', 'r-1', 2)).resolves.toBe(true);

    expect(repository.create).toHaveBeenCalledWith('/fidelizacion/canjes', {
      tarjeta_id: 't-1',
      recompensa_id: 'r-1',
      cantidad: 2,
    });
    expect(store.success()).toContain('Canje');
  });

  it('expone el error del canje', async () => {
    const store = setup();
    repository.create.mockReturnValue(throwError(() => new Error('sin puntos')));

    await expect(store.redeem('t-1', 'r-1', 1)).resolves.toBe(false);
    expect(store.error()).toBe('sin puntos');
  });
});
