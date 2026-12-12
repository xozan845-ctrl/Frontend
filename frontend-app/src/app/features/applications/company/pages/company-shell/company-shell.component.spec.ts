import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Component, signal } from '@angular/core';
import { of } from 'rxjs';
import CompanyShellComponent from './company-shell.component';
import { AuthStore } from '../../../auth/public-api';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import { NavigationStore } from '@domains/navigation/public-api';
import { BrandingService } from '@core/services/branding/branding.service';
import { CompanyStore } from '../../state/company/company.store';
import type { Company } from '../../models/company.model';
import type { Business } from '../../models/business.model';
import { BusinessContextService } from '../../services/business-context/business-context.service';
import type { User } from '@domains/session/public-api';

@Component({ standalone: true, template: '' })
class StubPageComponent {}

describe('CompanyShellComponent', () => {
  const companySignal = signal<Company | null>(null);
  const userSignal = signal<User | null>(null);
  const companyStore = {
    company: companySignal.asReadonly(),
    load: vi.fn(),
  };
  const branding = { setLogo: vi.fn(), reset: vi.fn() };
  let businessList: Business[] = [];
  const businessContext = {
    list: vi.fn(() => of(businessList)),
    switch: vi.fn((negocioId: string) =>
      of({
        user: { id: 'u-1', email: 'ana@tienda.com', name: 'Ana', negocioId },
        token: 'token',
        refreshToken: 'refresh-1',
      }),
    ),
  };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyShellComponent],
      providers: [
        provideRouter([{ path: 'app/empresa', component: StubPageComponent }]),
        {
          provide: AuthStore,
          useValue: {
            user: userSignal,
            refreshToken: () => 'refresh-1',
            setSession: vi.fn(),
          },
        },
        { provide: BusinessContextService, useValue: businessContext },
        {
          provide: CapabilitiesStore,
          useValue: {
            ensureLoaded: vi.fn(() => Promise.resolve(true)),
            manifest: signal(null),
            reset: vi.fn(),
          },
        },
        {
          provide: NavigationStore,
          useValue: {
            companyGroups: signal([]),
            logisticsBasePath: signal('/app/logistica'),
            setLogisticsBasePath: vi.fn(),
          },
        },
        { provide: CompanyStore, useValue: companyStore },
        { provide: BrandingService, useValue: branding },
      ],
    })
      .overrideComponent(CompanyShellComponent, { set: { providers: [] } })
      .compileComponents();
    const fixture = TestBed.createComponent(CompanyShellComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    companySignal.set(null);
    userSignal.set(null);
    businessList = [];
    TestBed.resetTestingModule();
  });

  it('abre el drawer móvil y lo cierra con Escape', async () => {
    const fixture = await setup();
    const toggle = fixture.nativeElement.querySelector(
      '[data-testid="company-sidebar-toggle"]',
    ) as HTMLButtonElement;

    toggle.click();
    expect(fixture.componentInstance.isSidebarOpen()).toBe(true);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(fixture.componentInstance.isSidebarOpen()).toBe(false);
  });

  it('debe mostrar el selector y cambiar de negocio', async () => {
    userSignal.set({
      id: 'u-1',
      email: 'ana@tienda.com',
      name: 'Ana',
      role: 'empresario',
      tenantId: 'e-1',
      negocioId: 'n-1',
    });
    businessList = [
      {
        id: 'n-1',
        code: 'principal',
        name: 'Negocio principal',
        verticalId: 'retail',
        packCode: 'pack_retail_ecommerce',
        packVersion: 1,
        isDefault: true,
      },
      {
        id: 'n-2',
        code: 'restaurante',
        name: 'Restaurante',
        verticalId: 'retail',
        packCode: 'pack_retail_restaurante',
        packVersion: 1,
        isDefault: false,
      },
    ];
    const fixture = await setup();
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector(
      '[data-testid="company-business-select"]',
    ) as HTMLSelectElement;
    expect(select).not.toBeNull();
    select.value = 'n-2';
    select.dispatchEvent(new Event('change'));

    expect(businessContext.switch).toHaveBeenCalledWith('n-2', 'refresh-1');
  });

  it('aplica el logo de la empresa a la pestaña', async () => {
    companySignal.set({
      id: 'c-1',
      name: 'Mi Empresa',
      logisticsMode: 'plataforma',
      type: 'comercial',
      status: 'activa',
      createdBy: 'u-1',
      createdAt: '2026-10-21T00:00:00.000Z',
      logoUrl: 'https://cdn.test/logo.png',
    });
    await setup();

    expect(branding.setLogo).toHaveBeenCalledWith('https://cdn.test/logo.png');
  });

  it('restaura el icono al salir del workspace', async () => {
    const fixture = await setup();
    fixture.destroy();

    expect(branding.reset).toHaveBeenCalled();
  });
});
