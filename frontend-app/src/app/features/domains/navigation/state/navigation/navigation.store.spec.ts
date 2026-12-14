import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationStore } from './navigation.store';
import { AuthStore, type User } from '@domains/session/public-api';
import { CapabilitiesStore } from '@domains/capabilities/public-api';

const owner: User = {
  id: 'u-1',
  email: 'owner@test.com',
  name: 'Owner',
  role: 'empresario',
  tenantId: 'e-1',
  negocioId: 'n-1',
};

describe('NavigationStore', () => {
  let canView: ReturnType<typeof vi.fn>;
  let userSignal: ReturnType<typeof signal<User | null>>;

  const setup = () => {
    canView = vi.fn(() => true);
    userSignal = signal<User | null>(owner);
    TestBed.configureTestingModule({
      providers: [
        NavigationStore,
        { provide: AuthStore, useValue: { user: userSignal.asReadonly() } },
        { provide: CapabilitiesStore, useValue: { canView } },
      ],
    });
    return TestBed.inject(NavigationStore);
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('compone la navegación de empresa con permisos y capacidades', () => {
    const store = setup();
    const items = store.companyGroups().flatMap((group) => group.items);

    expect(items.some((item) => item.id === 'company.sales')).toBe(true);
    expect(items.some((item) => item.id === 'company.catalog')).toBe(true);
    expect(items.find((item) => item.id === 'company.dashboard')?.label).toBe('Inicio');
    expect(items.find((item) => item.id === 'company.businesses')?.label).toBe('Negocios');
    expect(items.find((item) => item.id === 'company.personal')?.label).toBe('Personal');
    expect(items.find((item) => item.id === 'company.stores')?.label).toBe('Tiendas del negocio');
    expect(items.some((item) => item.id === 'company.sellers')).toBe(false);
    expect(canView).toHaveBeenCalled();
  });

  it('compone el inicio sin enlazarse a sí mismo ni mostrar módulos no listos', () => {
    const store = setup();
    const items = store.companyDashboardGroups().flatMap((group) => group.items);

    expect(items.some((item) => item.id === 'company.dashboard')).toBe(false);
    expect(items.some((item) => item.id === 'company.payroll')).toBe(false);
    expect(items.some((item) => item.id === 'company.sales')).toBe(true);
  });

  it('oculta módulos cuando la capacidad no está activa', () => {
    const store = setup();
    canView.mockImplementation((module: { features?: unknown }) => !module.features);

    const items = store.companyGroups().flatMap((group) => group.items);

    expect(items.some((item) => item.id === 'company.catalog')).toBe(false);
    expect(items.some((item) => item.id === 'company.dashboard')).toBe(true);
  });

  it('no muestra navegación de empresa a un comprador', () => {
    const store = setup();
    userSignal.set({ id: 'u-2', email: 'b@test.com', name: 'B', role: 'comprador' });

    expect(store.companyGroups()).toEqual([]);
  });

  it('ajusta los enlaces del contexto logístico al prefijo activo', () => {
    const store = setup();
    store.setLogisticsBasePath('/app/empresa/logistica/');

    const logistics = store.logisticsGroups().flatMap((group) => group.items);

    expect(logistics.every((item) => item.link.startsWith('/app/empresa/logistica'))).toBe(true);
    expect(store.logisticsBasePath()).toBe('/app/empresa/logistica');
  });

  it('ignora un prefijo logístico vacío', () => {
    const store = setup();
    store.setLogisticsBasePath('');

    expect(store.logisticsBasePath()).toBe('/app/logistica');
  });
});
