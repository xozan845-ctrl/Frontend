import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { firstValueFrom, of, throwError } from 'rxjs';
import { BusinessContextStore } from './business-context.store';
import { BusinessContextService } from '../../services/business-context/business-context.service';
import { AuthStore } from '../../../auth/public-api';
import { VERTICAL_PACK_REPOSITORY } from '@domains/capabilities/public-api';
import type { Business } from '../../models/business.model';

const business: Business = {
  id: 'n-1',
  code: 'principal',
  name: 'Negocio principal',
  verticalId: 'retail',
  verticalName: 'Retail',
  packCode: 'pack_retail_ecommerce',
  packVersion: 1,
  packName: 'Retail Ecommerce',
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

const suspended: Business = {
  ...business,
  id: 'n-3',
  code: 'suspendido',
  name: 'Negocio suspendido',
  isDefault: false,
  status: 'suspendido',
};

const vertical = {
  code: 'retail',
  name: 'Retail',
  operationModel: 'comercio',
  active: true,
};

const pack = {
  code: 'pack_retail_ecommerce',
  version: 1,
  verticalCode: 'retail',
  name: 'Retail Ecommerce',
  description: '',
  config: {},
  capabilities: [],
  regions: [],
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
    listByCompany: vi.fn(() => of([business, archived])),
    create: vi.fn(() =>
      of({ ...business, id: 'n-3', code: 'nuevo', name: 'Nuevo', isDefault: false }),
    ),
    changeStatus: vi.fn(() => of({ ...archived, status: 'archivado' })),
    switch: vi.fn(() =>
      of({
        user: { ...userSignal(), negocioId: 'n-2' },
        token: 'token',
        refreshToken: 'refresh-2',
      }),
    ),
  };
  const verticalPackRepo = {
    listVerticals: vi.fn(() => of([vertical])),
    listPacks: vi.fn(() => of([pack])),
    getPack: vi.fn(),
    listPackRegions: vi.fn(),
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        BusinessContextStore,
        { provide: BusinessContextService, useValue: service },
        { provide: AuthStore, useValue: auth },
        { provide: VERTICAL_PACK_REPOSITORY, useValue: verticalPackRepo },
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

  it('debe cargar todos los negocios de la empresa y excluir archivados del selector', async () => {
    const store = setup();

    await firstValueFrom(store.loadForCompany('e-1'));

    expect(service.listByCompany).toHaveBeenCalledWith('e-1');
    expect(store.businesses()).toHaveLength(2);
    expect(store.options()).toEqual([{ id: 'n-1', label: 'Negocio principal' }]);
    expect(store.defaultBusiness()?.id).toBe('n-1');
  });

  it('debe derivar filas con estado y acciones del negocio', async () => {
    service.listByCompany.mockReturnValueOnce(of([business, archived, suspended]));
    const store = setup();

    await firstValueFrom(store.loadForCompany('e-1'));
    const rows = store.businessRows();

    expect(rows.find((row) => row.id === 'n-1')).toMatchObject({
      isActive: true,
      statusLabel: 'Activo',
      canArchive: false,
      canRestore: false,
    });
    expect(rows.find((row) => row.id === 'n-2')).toMatchObject({
      isActive: false,
      statusLabel: 'Archivado',
      canArchive: false,
      canRestore: true,
    });
    expect(rows.find((row) => row.id === 'n-3')).toMatchObject({
      isActive: false,
      statusLabel: 'Suspendido',
      canArchive: true,
      canRestore: true,
    });
  });

  it('debe crear un negocio y refrescar la lista', async () => {
    const store = setup();

    const created = await firstValueFrom(
      store.create('e-1', {
        code: 'nuevo',
        name: 'Nuevo',
        verticalId: 'retail',
        packCode: 'pack_retail_ecommerce',
        packVersion: 1,
      }),
    );

    expect(service.create).toHaveBeenCalledWith('e-1', {
      code: 'nuevo',
      name: 'Nuevo',
      verticalId: 'retail',
      packCode: 'pack_retail_ecommerce',
      packVersion: 1,
    });
    expect(created?.id).toBe('n-3');
    expect(store.saving()).toBe(false);
    expect(store.saveError()).toBeNull();
    expect(store.businesses()).toHaveLength(2);
  });

  it('debe cambiar el estado de un negocio y refrescar la lista', async () => {
    const store = setup();

    const updated = await firstValueFrom(store.changeStatus('e-1', 'n-2', 'archivado'));

    expect(service.changeStatus).toHaveBeenCalledWith('e-1', 'n-2', 'archivado');
    expect(updated?.status).toBe('archivado');
    expect(store.saving()).toBe(false);
    expect(store.saveError()).toBeNull();
  });

  it('debe cargar verticales y packs del catálogo', async () => {
    const store = setup();

    store.loadVerticals();
    await vi.waitFor(() => expect(store.verticals()).toHaveLength(1));

    store.loadPacks('retail');
    await vi.waitFor(() => expect(store.packs()).toHaveLength(1));

    expect(store.catalogLoading()).toBe(false);
    expect(store.availablePacks()).toHaveLength(1);
    expect(verticalPackRepo.listPacks).toHaveBeenCalledWith('retail');
  });

  it('debe excluir los packs legacy del alta de negocios', async () => {
    verticalPackRepo.listPacks.mockReturnValueOnce(
      of([pack, { ...pack, code: 'pack_legacy', config: { legacy: true } }]),
    );
    const store = setup();

    store.loadPacks('retail');
    await vi.waitFor(() => expect(store.packs()).toHaveLength(2));

    expect(store.availablePacks()).toHaveLength(1);
    expect(store.availablePacks()[0].code).toBe('pack_retail_ecommerce');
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

  it('debe registrar errores de lista, alta, estado y catálogo', async () => {
    const store = setup();

    service.listByCompany.mockReturnValueOnce(throwError(() => new Error('lista')));
    await firstValueFrom(store.loadForCompany('e-1'));
    expect(store.error()).toBe('lista');

    service.create.mockReturnValueOnce(throwError(() => new Error('alta')));
    await firstValueFrom(
      store.create('e-1', {
        code: 'nuevo',
        name: 'Nuevo',
        verticalId: 'retail',
        packCode: 'pack_retail_ecommerce',
        packVersion: 1,
      }),
    );
    expect(store.saveError()).toBe('alta');

    service.changeStatus.mockReturnValueOnce(throwError(() => new Error('estado')));
    await firstValueFrom(store.changeStatus('e-1', 'n-2', 'activo'));
    expect(store.saveError()).toBe('estado');

    verticalPackRepo.listVerticals.mockReturnValueOnce(throwError(() => new Error('verticales')));
    store.loadVerticals();
    await vi.waitFor(() => expect(store.saveError()).toBe('verticales'));

    verticalPackRepo.listPacks.mockReturnValueOnce(throwError(() => new Error('packs')));
    store.loadPacks('retail');
    await vi.waitFor(() => expect(store.saveError()).toBe('packs'));
  });

  it('debe limpiar el estado', () => {
    const store = setup();
    store.reset();
    expect(store.businesses()).toEqual([]);
    expect(store.verticals()).toEqual([]);
    expect(store.packs()).toEqual([]);
    expect(store.error()).toBeNull();
    expect(store.saveError()).toBeNull();
  });
});
