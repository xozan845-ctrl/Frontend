import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import ClinicalRecordsComponent from './clinical-records.component';
import { ClinicalRecordsStore } from '../../state/clinical-records/clinical-records.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import { AuthStore } from '@domains/session/public-api';

describe('ClinicalRecordsComponent', () => {
  const setup = async () => {
    const repository = {
      list: vi.fn((endpoint: string) => {
        if (endpoint.includes('/registros/esquemas')) return of([{ tipo: 'historia_clinica' }]);
        if (endpoint.includes('/partes/p-1/registros'))
          return of([{ id: 'r-1', tipo: 'nota', titulo: 'Control' }]);
        return of([{ id: 'p-1', nombre: 'Ana' }]);
      }),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({ id: 'r-2' })),
      action: vi.fn(() => of({})),
    };
    await TestBed.configureTestingModule({
      imports: [ClinicalRecordsComponent],
      providers: [
        ClinicalRecordsStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repository },
        { provide: AuthStore, useValue: { user: () => ({ tenantId: 'e-1' }) } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ClinicalRecordsComponent);
    fixture.detectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.store.loading()).toBe(false));
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('pinta las partes y los registros', async () => {
    const fixture = await setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Ana');
    expect(text).toContain('Control');
    expect(text).toContain('historia_clinica');
  });

  it('abre el formulario y envía un registro', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.toggleForm();
    expect(component.showForm()).toBe(true);

    await component.submit({ tipo: 'nota', titulo: 'Control' });
    expect(component.showForm()).toBe(false);
  });
});
