import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import { AuthStore, type User } from '@domains/session/public-api';
import { BUSINESS_REPOSITORY } from '../../repositories/business.repository';
import { BUSINESS_CATALOG_REPOSITORY } from '../../repositories/business-catalog.repository';
import { BusinessSetupStore } from './business-setup.store';

const pack = {
  code: 'pack_retail',
  version: 1,
  verticalId: 'retail',
  name: 'Comercio',
  regions: ['NI'],
  config: {},
};
describe('BusinessSetupStore', () => {
  const setup = () => {
    const user = signal<User>({
      id: 'user',
      name: 'Test',
      email: 'test@example.invalid',
      role: 'empresario',
    });
    const catalog = {
      loadVerticals: vi.fn(() => of([{ code: 'retail', name: 'Comercio', active: true }])),
      loadPacks: vi.fn(() => of([pack])),
      loadPack: vi.fn(() => of(pack)),
      createCompany: vi.fn(() => of({ id: 'company' })),
    };
    const businesses = { createBusiness: vi.fn(() => of({ id: 'business' })) };
    const refreshTokenOnce = vi.fn(async () => {
      user.set({ ...user(), tenantId: 'company' });
      return true;
    });
    TestBed.configureTestingModule({
      providers: [
        BusinessSetupStore,
        { provide: AuthStore, useValue: { isAuthenticated: () => true, user, refreshTokenOnce } },
        { provide: BUSINESS_REPOSITORY, useValue: businesses },
        { provide: BUSINESS_CATALOG_REPOSITORY, useValue: catalog },
      ],
    });
    const store = TestBed.inject(BusinessSetupStore);
    store.selectVertical('retail');
    store.selectPack('pack_retail@1');
    return { store, user, catalog, businesses, refreshTokenOnce };
  };
  it('debe crear solo la empresa cuando el servidor crea también el negocio principal', async () => {
    const { store, catalog, businesses, refreshTokenOnce } = setup();
    store.submit({ mode: 'company', name: 'Nueva', slug: 'nueva', code: '', regionCode: 'NI' });
    await vi.waitFor(() => expect(store.created()).toBe(true));
    expect(catalog.createCompany).toHaveBeenCalledOnce();
    expect(businesses.createBusiness).not.toHaveBeenCalled();
    expect(refreshTokenOnce).toHaveBeenCalledOnce();
  });
  it('debe crear otro negocio sin duplicar la empresa cuando hay tenant activo', () => {
    const { store, user, catalog, businesses } = setup();
    user.set({ ...user(), tenantId: 'company' });
    store.submit({
      mode: 'business',
      name: 'Sucursal',
      slug: '',
      code: 'sucursal',
      regionCode: '',
    });
    expect(store.created()).toBe(true);
    expect(businesses.createBusiness).toHaveBeenCalledOnce();
    expect(catalog.createCompany).not.toHaveBeenCalled();
  });
  it('debe rechazar una región ajena cuando crea la empresa', () => {
    const { store, catalog } = setup();
    store.submit({ mode: 'company', name: 'Nueva', slug: 'nueva', code: '', regionCode: 'XX' });
    expect(store.created()).toBe(false);
    expect(store.error()).toContain('región admitida');
    expect(catalog.createCompany).not.toHaveBeenCalled();
  });
  it('debe conservar el error sin anunciar éxito cuando el alta falla', () => {
    const { store, catalog } = setup();
    vi.mocked(catalog.createCompany).mockReturnValue(
      throwError(() => new Error('Acceso denegado')),
    );
    store.submit({ mode: 'company', name: 'Nueva', slug: 'nueva', code: '', regionCode: 'NI' });
    expect(store.created()).toBe(false);
    expect(store.error()).toContain('denegado');
  });
  it('descarta un pack tardío cuando el usuario ya cambió de vertical', () => {
    const { store, catalog } = setup();
    const pending = new Subject<typeof pack>();
    vi.mocked(catalog.loadPack).mockReturnValue(pending);
    store.selectPack('pack_retail@1');
    vi.mocked(catalog.loadPacks).mockReturnValue(of([]));
    store.selectVertical('farmacia');
    pending.next(pack);
    expect(store.selectedPack()).toBeNull();
    expect(store.packs()).toEqual([]);
  });
  it('rechaza el detalle de otro pack y limpia selecciones vacías', () => {
    const { store, catalog } = setup();
    vi.mocked(catalog.loadPack).mockReturnValue(of({ ...pack, version: 2 }));
    store.selectPack('pack_retail@1');
    expect(store.error()).toContain('no corresponde');
    store.selectPack('');
    expect(store.selectedPack()).toBeNull();
    expect(store.loading()).toBe(false);
    store.selectVertical('');
    expect(store.packs()).toEqual([]);
    expect(store.loading()).toBe(false);
  });
  it('debe ignorar el error del pack anterior cuando cambia de vertical', () => {
    const { store, catalog } = setup();
    const pending = new Subject<typeof pack>();
    vi.mocked(catalog.loadPack).mockReturnValue(pending);
    store.selectPack('pack_retail@1');
    vi.mocked(catalog.loadPacks).mockReturnValue(of([]));
    store.selectVertical('farmacia');
    pending.error(new Error('Error tardío de retail'));
    expect(store.error()).toBeNull();
    expect(store.loading()).toBe(false);
    expect(store.selectedPack()).toBeNull();
  });
  it('no duplica un POST de alta cuando se envía dos veces mientras guarda', () => {
    const { store, catalog } = setup();
    const pending = new Subject<{ id: string }>();
    vi.mocked(catalog.createCompany).mockReturnValue(pending);
    const draft = {
      mode: 'company' as const,
      name: 'Nueva',
      slug: 'nueva',
      code: '',
      regionCode: 'NI',
    };
    store.submit(draft);
    store.submit(draft);
    expect(catalog.createCompany).toHaveBeenCalledOnce();
    expect(store.saving()).toBe(true);
  });
  it('exige empresa activa para un negocio adicional y sesión renovada para el alta inicial', async () => {
    const { store, refreshTokenOnce } = setup();
    store.submit({ mode: 'business', name: 'Nueva', slug: '', code: 'nueva', regionCode: '' });
    expect(store.error()).toContain('empresa activa');
    refreshTokenOnce.mockResolvedValue(false);
    store.submit({ mode: 'company', name: 'Nueva', slug: 'nueva', code: '', regionCode: 'NI' });
    await vi.waitFor(() => expect(store.error()).toContain('Vuelve a iniciar sesión'));
    expect(store.created()).toBe(false);
  });
  it('carga verticales y conserva el fallo del catálogo para reintentar', () => {
    const { store, catalog } = setup();
    store.loadVerticals();
    expect(store.verticals()[0].code).toBe('retail');
    vi.mocked(catalog.loadVerticals).mockReturnValue(throwError(() => new Error('Sin conexión')));
    store.loadVerticals();
    expect(store.error()).toBe('Sin conexión');
    vi.mocked(catalog.loadPacks).mockReturnValue(of([{ ...pack, verticalId: 'farmacia' }]));
    store.selectVertical('retail');
    expect(store.error()).toContain('no corresponde');
    store.selectPack('');
    store.submit({ mode: 'company', name: 'Nueva', slug: 'nueva', code: '', regionCode: 'NI' });
    expect(store.error()).toContain('pack válido');
  });
});
