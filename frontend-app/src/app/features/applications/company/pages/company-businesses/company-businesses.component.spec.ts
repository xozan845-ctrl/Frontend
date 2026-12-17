import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import CompanyBusinessesComponent from './company-businesses.component';
import { AuthStore } from '../../../auth/public-api';
import { BusinessContextStore } from '../../state/business-context/business-context.store';
import { CompanyBusinessesStore } from '../../state/company-businesses/company-businesses.store';
import { NotificationService } from '@core/services/notification/notification.service';
import { SeoService } from '@core/services/seo/seo.service';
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

const secondary: Business = {
  ...business,
  id: 'n-2',
  code: 'restaurante',
  name: 'Restaurante',
  verticalName: 'Retail',
  packName: 'Retail Restaurante',
  isDefault: false,
  status: 'activo',
};

const archived: Business = {
  ...secondary,
  id: 'n-3',
  code: 'archivado',
  name: 'Archivado',
  status: 'archivado',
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

describe('CompanyBusinessesComponent', () => {
  const businesses = signal<Business[]>([business, secondary, archived]);
  const activeBusinessId = signal('n-1');
  const loading = signal(false);
  const error = signal<string | null>(null);
  const saving = signal(false);
  const saveError = signal<string | null>(null);
  const saveErrorRequiresPlan = signal(false);

  const businessRows = computed(() =>
    businesses().map((item) => ({
      ...item,
      isActive: item.id === activeBusinessId(),
      statusLabel:
        item.status === 'archivado'
          ? 'Archivado'
          : item.status === 'suspendido'
            ? 'Suspendido'
            : 'Activo',
      canArchive: item.status !== 'archivado' && !item.isDefault && item.id !== activeBusinessId(),
      canRestore: item.status === 'archivado' || item.status === 'suspendido',
    })),
  );

  const businessContext = {
    activeBusinessId: activeBusinessId.asReadonly(),
    switchBusiness: vi.fn(() => of(true)),
  };
  const adminStore = {
    businesses: businesses.asReadonly(),
    businessRows,
    verticals: signal([vertical]).asReadonly(),
    availablePacks: signal([pack]).asReadonly(),
    loading: loading.asReadonly(),
    catalogLoading: signal(false).asReadonly(),
    saving: saving.asReadonly(),
    error: error.asReadonly(),
    saveError: saveError.asReadonly(),
    saveErrorRequiresPlan: saveErrorRequiresPlan.asReadonly(),
    load: vi.fn(() => of(businesses())),
    loadVerticals: vi.fn(),
    loadPacks: vi.fn(),
    create: vi.fn(() =>
      of({ ...business, id: 'n-4', code: 'nuevo', name: 'Nuevo', isDefault: false }),
    ),
    changeStatus: vi.fn(() => of({ ...archived, status: 'archivado' })),
    rename: vi.fn((_companyId: string, _id: string, name: string) => of({ ...business, name })),
    clearSaveError: vi.fn(),
  };
  const auth = {
    user: signal({
      id: 'u-1',
      name: 'Eva',
      email: 'eva@test',
      role: 'empresario',
      tenantId: 'e-1',
    }).asReadonly(),
  };
  const notifications = { showSuccess: vi.fn(), showError: vi.fn() };
  const seo = { setPage: vi.fn(), updateTitle: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyBusinessesComponent],
      providers: [
        provideRouter([]),
        { provide: BusinessContextStore, useValue: businessContext },
        { provide: CompanyBusinessesStore, useValue: adminStore },
        { provide: AuthStore, useValue: auth },
        { provide: NotificationService, useValue: notifications },
        { provide: SeoService, useValue: seo },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyBusinessesComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    businesses.set([business, secondary, archived]);
    activeBusinessId.set('n-1');
    loading.set(false);
    error.set(null);
    saving.set(false);
    saveError.set(null);
    saveErrorRequiresPlan.set(false);
    TestBed.resetTestingModule();
  });

  it('debe listar negocios y marcar el activo', async () => {
    const fixture = await setup();

    expect(
      fixture.nativeElement.querySelectorAll('[data-testid="company-business-row"]'),
    ).toHaveLength(3);
    expect(fixture.nativeElement.textContent).toContain('Negocio principal');
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-business-use-n-1"]').disabled,
    ).toBe(true);
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-business-use-n-2"]').disabled,
    ).toBe(false);
  });

  it('debe abrir el alta y enviar el formulario', async () => {
    const fixture = await setup();

    fixture.nativeElement.querySelector('[data-testid="company-business-create"]').click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-business-form"]'),
    ).not.toBeNull();

    fixture.componentInstance.form.patchValue({
      code: 'nuevo',
      name: 'Nuevo',
      verticalId: 'retail',
      packKey: 'pack_retail_ecommerce|1',
    });
    fixture.componentInstance.submit();

    expect(adminStore.create).toHaveBeenCalledWith('e-1', {
      code: 'nuevo',
      name: 'Nuevo',
      verticalId: 'retail',
      packCode: 'pack_retail_ecommerce',
      packVersion: 1,
    });
    expect(fixture.componentInstance.creating()).toBe(false);
    expect(notifications.showSuccess).toHaveBeenCalled();
  });

  it('debe mostrar el enlace a planes cuando el alta requiere suscripción', async () => {
    const fixture = await setup();
    fixture.componentInstance.openCreate();
    saveError.set('Para operar más de un negocio se requiere la suscripción mensual.');
    saveErrorRequiresPlan.set(true);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const alert = host.querySelector('[data-testid="company-business-save-error"]');
    const link = host.querySelector(
      '[data-testid="company-business-plans-link"]',
    ) as HTMLAnchorElement;

    expect(alert?.classList.contains('alert-warning')).toBe(true);
    expect(link).not.toBeNull();
    expect(link.getAttribute('href')).toBe('/plans');
    expect(link.textContent).toContain('Ver planes');
  });

  it('no debe crear un negocio con formulario inválido', async () => {
    const fixture = await setup();

    fixture.componentInstance.openCreate();
    fixture.componentInstance.submit();

    expect(adminStore.create).not.toHaveBeenCalled();
  });

  it('debe renombrar un negocio desde el modal', async () => {
    const fixture = await setup();

    fixture.nativeElement.querySelector('[data-testid="company-business-rename-n-1"]').click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-business-rename-modal"]'),
    ).not.toBeNull();

    fixture.componentInstance.renameForm.setValue({ name: 'TecnoWave Retail' });
    fixture.componentInstance.submitRename();

    expect(adminStore.rename).toHaveBeenCalledWith('e-1', 'n-1', 'TecnoWave Retail');
    expect(notifications.showSuccess).toHaveBeenCalledWith(
      'Negocio "TecnoWave Retail" renombrado.',
    );
  });

  it('no debe renombrar con un nombre inválido', async () => {
    const fixture = await setup();

    fixture.componentInstance.openRename(business);
    fixture.componentInstance.renameForm.setValue({ name: 'x' });
    fixture.componentInstance.submitRename();

    expect(adminStore.rename).not.toHaveBeenCalled();
  });

  it('debe archivar un negocio no predeterminado y no activo', async () => {
    const fixture = await setup();

    fixture.nativeElement.querySelector('[data-testid="company-business-archive-n-2"]').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[data-testid="company-business-confirm-archive"]').click();

    expect(adminStore.changeStatus).toHaveBeenCalledWith('e-1', 'n-2', 'archivado');
  });

  it('debe reactivar un negocio archivado', async () => {
    const fixture = await setup();

    fixture.nativeElement.querySelector('[data-testid="company-business-restore-n-3"]').click();

    expect(adminStore.changeStatus).toHaveBeenCalledWith('e-1', 'n-3', 'activo');
  });

  it('debe cambiar de negocio y navegar a sus tiendas', async () => {
    const fixture = await setup();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture.nativeElement.querySelector('[data-testid="company-business-stores-n-2"]').click();

    expect(businessContext.switchBusiness).toHaveBeenCalledWith('n-2');
    expect(navigate).toHaveBeenCalledWith('/app/empresa/tiendas');
  });

  it('debe cargar packs al cambiar de vertical', async () => {
    const fixture = await setup();

    fixture.componentInstance.form.controls.verticalId.setValue('retail');
    fixture.componentInstance.onVerticalChange();

    expect(adminStore.loadPacks).toHaveBeenCalledWith('retail');
  });

  it('debe autogenerar el código del negocio desde el nombre y respetar edición manual', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;

    component.openCreate();
    fixture.detectChanges();
    component.form.controls.name.setValue('Restaurante Centro');
    fixture.detectChanges();

    expect(component.form.controls.code.value).toBe('restaurante_centro');
    expect(
      (
        fixture.nativeElement.querySelector(
          '[data-testid="company-business-code"]',
        ) as HTMLInputElement
      ).value,
    ).toBe('restaurante_centro');

    component.form.controls.code.setValue('mi_negocio');
    component.form.controls.name.setValue('Otro negocio');
    expect(component.form.controls.code.value).toBe('mi_negocio');
  });

  it('debe mostrar vacío y error', async () => {
    businesses.set([]);
    const fixture = await setup();
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-businesses-empty"]'),
    ).not.toBeNull();

    error.set('No se pudieron cargar los negocios.');
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[data-testid="company-businesses-error"]').textContent,
    ).toContain('No se pudieron cargar los negocios.');
  });
});
