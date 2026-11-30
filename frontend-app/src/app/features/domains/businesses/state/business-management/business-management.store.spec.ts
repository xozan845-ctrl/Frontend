import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import type { Business } from '../../models/business.model';
import { AuthStore } from '@domains/session/public-api';
import { BUSINESS_REPOSITORY } from '../../repositories/business.repository';
import { BusinessManagementStore } from './business-management.store';
describe('BusinessManagementStore', () => {
  it('lista negocios activos y suspendidos del tenant y limpia la vista al perder ese contexto', () => {
    let company: string | undefined = 'company';
    const item: Business = {
      id: 'business',
      companyId: 'company',
      name: 'Principal',
      code: 'principal',
      verticalId: 'retail',
      pack: { code: 'pack_retail', version: 1 },
      status: 'suspendido',
      isDefault: true,
    };
    const loadCompanyBusinesses = vi.fn(() => of([item]));
    TestBed.configureTestingModule({
      providers: [
        BusinessManagementStore,
        { provide: AuthStore, useValue: { user: () => ({ tenantId: company }) } },
        { provide: BUSINESS_REPOSITORY, useValue: { loadCompanyBusinesses } },
      ],
    });
    const store = TestBed.inject(BusinessManagementStore);
    store.loadBusinesses();
    expect(store.items()[0].status).toBe('suspendido');
    expect(store.loading()).toBe(false);
    company = undefined;
    store.loadBusinesses();
    expect(store.items()).toEqual([]);
    expect(store.error()).toContain('empresa activa');
    company = 'company';
    const pending = new Subject<Business[]>();
    loadCompanyBusinesses.mockReturnValue(pending);
    store.loadBusinesses();
    company = 'other';
    pending.next([item]);
    expect(store.items()).toEqual([]);
  });
  it('debe rechazar registros de otra empresa cuando carga la administración', () => {
    TestBed.configureTestingModule({
      providers: [
        BusinessManagementStore,
        { provide: AuthStore, useValue: { user: () => ({ tenantId: 'company' }) } },
        {
          provide: BUSINESS_REPOSITORY,
          useValue: { loadCompanyBusinesses: () => of([{ id: 'b', companyId: 'other-company' }]) },
        },
      ],
    });
    const store = TestBed.inject(BusinessManagementStore);
    store.loadBusinesses();
    expect(store.items()).toEqual([]);
    expect(store.error()).toContain('otra empresa');
  });
});
