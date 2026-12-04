import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { DigitalDeliveriesStore } from './digital-deliveries.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';

describe('DigitalDeliveriesStore', () => {
  let repository: {
    list: ReturnType<typeof vi.fn>;
    options: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    action: ReturnType<typeof vi.fn>;
  };

  const setup = () => {
    repository = {
      list: vi.fn(() => of([{ id: 'd-1', token: 'tok', sku: 'SKU-1', estado: 'activo' }])),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({})),
      action: vi.fn(() => of({})),
    };
    TestBed.configureTestingModule({
      providers: [
        DigitalDeliveriesStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repository },
      ],
    });
    return TestBed.inject(DigitalDeliveriesStore);
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('carga accesos digitales de una orden', async () => {
    const store = setup();
    await store.load('o-1');

    expect(repository.list).toHaveBeenCalledWith('/pedidos/o-1/entregas-digitales');
    expect(store.deliveries()).toHaveLength(1);
  });

  it('exige id de orden', async () => {
    const store = setup();
    await store.load('  ');

    expect(store.error()).toContain('orden');
    expect(repository.list).not.toHaveBeenCalled();
  });

  it('expone el error del backend', async () => {
    const store = setup();
    repository.list.mockReturnValue(throwError(() => new Error('boom')));

    await store.load('o-1');
    expect(store.error()).toBe('boom');
  });
});
