import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { firstValueFrom, of, throwError } from 'rxjs';
import { BusinessContextStore } from './business-context.store';
import { BusinessContextService } from '../../services/business-context/business-context.service';
import { AuthStore } from '../../../auth/public-api';
import type { Business } from '../../models/business.model';

const business: Business = {
  id: 'n-1',
  code: 'principal',
  name: 'Negocio principal',
  verticalId: 'retail',
  packCode: 'pack_retail_ecommerce',
  packVersion: 1,
  isDefault: true,
  status: 'activo',
};

const archived: Business = {
  ...business,
  id: 'n-2',
  code: 'archivado',
  name: 'Negocio archivado',
  isDefault: false,
  status: 'archivado',
};

describe('BusinessContextStore', () => {
  const userSignal = signal({ id: 'u-1', email: 'ana@tienda.com', name: 'Ana', negocioId: 'n-1' });
  const auth = {
    user: userSignal,
    refreshToken: () => 'refresh-1',
    setSession: vi.fn(),
  };
  const service = {
    list: vi.fn(() => of([business])),
    switch: vi.fn(() =>
      of({
        user: { ...userSignal(), negocioId: 'n-2' },
        token: 'token',
        refreshToken: 'refresh-2',
      }),
    ),
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        BusinessContextStore,
        { provide: BusinessContextService, useValue: service },
        { provide: AuthStore, useValue: auth },
      ],
    });
    return TestBed.inject(BusinessContextStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    userSignal.set({ id: 'u-1', email: 'ana@tienda.com', name: 'Ana', negocioId: 'n-1' });
    TestBed.resetTestingModule();
  });

  it('debe cargar negocios y calcular opciones', async () => {
    const store = setup();
    await firstValueFrom(store.load());

    expect(store.businesses()).toHaveLength(1);
    expect(store.options()).toEqual([{ id: 'n-1', label: 'Negocio principal' }]);
    expect(store.defaultBusiness()?.id).toBe('n-1');
    expect(store.activeBusinessId()).toBe('n-1');
  });

  it('debe resolver el nombre del negocio activo', async () => {
    const store = setup();

    await firstValueFrom(store.load());

    expect(store.activeBusinessName()).toBe('Negocio principal');
  });

  it('debe recargar el selector y excluir archivados', async () => {
    service.list.mockReturnValueOnce(of([business, archived]));
    const store = setup();

    await firstValueFrom(store.reload());

    expect(service.list).toHaveBeenCalled();
    expect(store.businesses()).toHaveLength(2);
    expect(store.options()).toEqual([{ id: 'n-1', label: 'Negocio principal' }]);
    expect(store.defaultBusiness()?.id).toBe('n-1');
  });

  it('debe cambiar el negocio y actualizar la sesión', async () => {
    const store = setup();

    await expect(firstValueFrom(store.switchBusiness('n-2'))).resolves.toBe(true);
    expect(service.switch).toHaveBeenCalledWith('n-2', 'refresh-1');
    expect(auth.setSession).toHaveBeenCalled();
  });

  it('debe fallar cerrado sin refresh token o con error del servicio', async () => {
    const store = setup();
    auth.refreshToken = () => '';
    await expect(firstValueFrom(store.switchBusiness('n-2'))).resolves.toBe(false);
    auth.refreshToken = () => 'refresh-1';
    service.list.mockReturnValueOnce(throwError(() => new Error('boom')));
    await firstValueFrom(store.load());
    expect(store.error()).toBe('boom');
  });

  it('debe limpiar el estado', () => {
    const store = setup();
    store.reset();
    expect(store.businesses()).toEqual([]);
    expect(store.error()).toBeNull();
  });
});
