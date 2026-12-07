import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanyLocationModalComponent } from './company-location-modal.component';
import type {
  CompanyLocation,
  CompanyLocationFormValue,
} from '@domains/company-catalog/public-api';

const LOCATION: CompanyLocation = {
  id: 'loc-1',
  companyId: 'e-1',
  businessId: null,
  code: 'BOD-01',
  name: 'Bodega central',
  type: 'bodega',
  address: 'Managua',
  isDefault: true,
  active: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('CompanyLocationModalComponent', () => {
  let fixture: ComponentFixture<CompanyLocationModalComponent>;

  const setup = (item: CompanyLocation | null = null) => {
    TestBed.configureTestingModule({ imports: [CompanyLocationModalComponent] });
    fixture = TestBed.createComponent(CompanyLocationModalComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('mode', item ? 'edit' : 'create');
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe precargar la ubicación al editar', () => {
    const fixture = setup(LOCATION);
    const form = fixture.componentInstance.form;

    expect(form.controls.code.value).toBe('BOD-01');
    expect(form.controls.name.value).toBe('Bodega central');
    expect(form.controls.isDefault.value).toBe(true);
  });

  it('debe emitir la ubicación normalizada', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const saved: CompanyLocationFormValue[] = [];
    component.save.subscribe((value) => saved.push(value));

    component.form.setValue({
      code: 'SUC-01',
      name: ' Sucursal ',
      type: 'sucursal',
      address: ' León ',
      isDefault: false,
      active: true,
    });
    component.submit();

    expect(saved).toEqual([
      {
        code: 'SUC-01',
        name: 'Sucursal',
        type: 'sucursal',
        address: 'León',
        isDefault: false,
        active: true,
      },
    ]);
  });
});
