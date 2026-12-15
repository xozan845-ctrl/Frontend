import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { firstValueFrom, of, throwError } from 'rxjs';
import { CompanyBusinessesStore } from './company-businesses.store';
import { CompanyBusinessesService } from '../../services/company-businesses/company-businesses.service';
import { BusinessContextStore } from '../business-context/business-context.store';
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

describe('CompanyBusinessesStore', () => {
  const activeBusinessId = signal('n-1');
  const businessContext = {
    activeBusinessId: activeBusinessId.asReadonly(),
    reload: vi.fn(() => of([business])),
  };
  const service = {
    listByCompany: vi.fn(() => of([business, archived, suspended])),
    create: vi.fn(() =>
      of({ ...business, id: 'n-4', code: 'nuevo', name: 'Nuevo', isDefault: false }),
    ),
    changeStatus: vi.fn(() => of({ ...archived, status: 'archivado' })),
    rename: vi.fn(() => of({ ...business, name: 'Negocio renombrado' })),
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
        CompanyBusinessesStore,
        { provide: CompanyBusinessesService, useValue: service },
        { provide: BusinessContextStore, useValue: businessContext },
        { provide: VERTICAL_PACK_REPOSITORY, useValue: verticalPackRepo },
      ],
    });
    return TestBed.inject(CompanyBusinessesStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    activeBusinessId.set('n-1');
    TestBed.resetTestingModule();
  });

  it('debe cargar el listado completo de la empresa', async () => {
    const store = setup();

    await firstValueFrom(store.load('e-1'));

    expect(service.listByCompany).toHaveBeenCalledWith('e-1');
    expect(store.businesses()).toHaveLength(3);
    expect(store.loading()).toBe(false);
    expect(store.error()).toBeNull();
  });

  it('debe derivar filas con estado y acciones del negocio', async () => {
    const store = setup();
    await firstValueFrom(store.load('e-1'));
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

  it('debe crear un negocio y refrescar lista y selector', async () => {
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
    expect(service.listByCompany).toHaveBeenCalledWith('e-1');
    expect(businessContext.reload).toHaveBeenCalled();
    expect(created?.id).toBe('n-4');
    expect(store.saving()).toBe(false);
    expect(store.saveError()).toBeNull();
  });

  it('debe renombrar un negocio y refrescar lista y selector', async () => {
    const store = setup();

    const updated = await firstValueFrom(store.rename('e-1', 'n-1', 'Negocio renombrado'));

    expect(service.rename).toHaveBeenCalledWith('e-1', 'n-1', 'Negocio renombrado');
    expect(service.listByCompany).toHaveBeenCalledWith('e-1');
    expect(businessContext.reload).toHaveBeenCalled();
    expect(updated?.name).toBe('Negocio renombrado');
    expect(store.saving()).toBe(false);
    expect(store.saveError()).toBeNull();
  });

  it('debe cambiar el estado de un negocio y refrescar lista y selector', async () => {
    const store = setup();

    const updated = await firstValueFrom(store.changeStatus('e-1', 'n-2', 'archivado'));

    expect(service.changeStatus).toHaveBeenCalledWith('e-1', 'n-2', 'archivado');
    expect(service.listByCompany).toHaveBeenCalledWith('e-1');
    expect(businessContext.reload).toHaveBeenCalled();
    expect(updated?.status).toBe('archivado');
    expect(store.saving()).toBe(false);
    expect(store.saveError()).toBeNull();
  });

  it('debe registrar errores de lista, alta, estado y catálogo', async () => {
    const store = setup();

    service.listByCompany.mockReturnValueOnce(throwError(() => new Error('lista')));
    await firstValueFrom(store.load('e-1'));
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
    expect(store.saveErrorRequiresPlan()).toBe(false);

    service.create.mockReturnValueOnce(
      throwError(() => Object.assign(new Error('plan'), { requiresPlan: true })),
    );
    await firstValueFrom(
      store.create('e-1', {
        code: 'otro',
        name: 'Otro',
        verticalId: 'retail',
        packCode: 'pack_retail_ecommerce',
        packVersion: 1,
      }),
    );
    expect(store.saveError()).toBe('plan');
    expect(store.saveErrorRequiresPlan()).toBe(true);

    service.rename.mockReturnValueOnce(throwError(() => new Error('renombre')));
    await firstValueFrom(store.rename('e-1', 'n-1', 'X'));
    expect(store.saveError()).toBe('renombre');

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
