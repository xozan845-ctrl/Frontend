import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import CompanyDashboardComponent from './company-dashboard.component';
import { AuthStore } from '../../../auth/public-api';
import { NavigationStore } from '@domains/navigation/public-api';
import { BusinessContextStore } from '../../state/business-context/business-context.store';
import { SeoService } from '@core/services/seo/seo.service';
import type { CapabilityModuleGroup } from '@core/workspace/models/capability-module.model';
import type { User } from '@domains/session/public-api';

const dashboardGroups: CapabilityModuleGroup[] = [
  {
    section: 'operacion',
    label: 'Negocio · Operación',
    items: [
      {
        id: 'company.sales',
        label: 'Ventas',
        icon: 'fa-solid fa-cart-shopping',
        link: '/app/empresa/ventas',
        testId: 'company-nav-ventas',
        workspace: 'company',
        section: 'operacion',
        status: 'ready',
      },
    ],
  },
];

describe('CompanyDashboardComponent', () => {
  const user = signal<User | null>({
    id: 'u-1',
    name: 'Ana',
    email: 'ana@test',
    role: 'empresario',
    tenantId: 'e-1',
  });
  const auth = {
    user: user.asReadonly(),
    isCompanyOwner: () => user()?.role === 'empresario',
  };
  const groupsSignal = signal<CapabilityModuleGroup[]>(dashboardGroups);
  const navigation = {
    companyDashboardGroups: groupsSignal.asReadonly(),
  };
  const businessContext = {
    activeBusinessName: signal('Negocio principal').asReadonly(),
    options: signal([{ id: 'n-1', label: 'Negocio principal' }]).asReadonly(),
  };
  const seo = { setPage: vi.fn(), updateTitle: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyDashboardComponent],
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: auth },
        { provide: NavigationStore, useValue: navigation },
        { provide: BusinessContextStore, useValue: businessContext },
        { provide: SeoService, useValue: seo },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyDashboardComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    groupsSignal.set(dashboardGroups);
    user.set({
      id: 'u-1',
      name: 'Ana',
      email: 'ana@test',
      role: 'empresario',
      tenantId: 'e-1',
    });
    TestBed.resetTestingModule();
  });

  it('debe mostrar la bienvenida cuando hay un negocio activo', async () => {
    const fixture = await setup();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Hola, Ana');
    expect(fixture.nativeElement.textContent).toContain('Negocio principal');
  });

  it('debe dejar los enlaces de módulos en el menú cuando ya están habilitados', async () => {
    const fixture = await setup();

    expect(fixture.nativeElement.querySelector('a[href="/app/empresa/ventas"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Elige un módulo del menú izquierdo');
  });

  it('debe usar un saludo genérico cuando el nombre está vacío', async () => {
    user.update((current) => (current ? { ...current, name: '  ' } : current));
    const fixture = await setup();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Hola, equipo');
  });

  it('debe ofrecer el alta de empresa cuando el propietario no tiene tenant ni módulos', async () => {
    groupsSignal.set([]);
    user.set({
      id: 'u-3',
      name: 'Nuevo',
      email: 'nuevo@test',
      role: 'empresario',
    });
    const fixture = await setup();

    expect(
      fixture.nativeElement.querySelector('[data-testid="company-dashboard-onboarding"]'),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-dashboard-empty"]'),
    ).toBeNull();
  });

  it('debe mostrar el vacío cuando no hay módulos disponibles', async () => {
    groupsSignal.set([]);
    const fixture = await setup();

    expect(
      fixture.nativeElement.querySelector('[data-testid="company-dashboard-empty"]'),
    ).not.toBeNull();
  });

  it('debe explicar el alcance al personal delegado', async () => {
    user.set({
      id: 'u-2',
      name: 'Luis',
      email: 'luis@test',
      role: 'operativo',
      tenantId: 'e-1',
      negocioId: 'n-1',
      rolEmpresaId: 'r-1',
      permissions: ['ordenes.leer'],
    });
    const fixture = await setup();

    expect(fixture.nativeElement.textContent).toContain('Hola, Luis');
    expect(fixture.nativeElement.textContent).toContain('Tu acceso depende');
  });
});
