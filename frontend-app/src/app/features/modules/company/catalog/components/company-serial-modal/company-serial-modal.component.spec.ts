import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CompanySerialModalComponent } from './company-serial-modal.component';
import type {
  CompanySerialUnit,
  CompanySerialUnitFormValue,
} from '@domains/company-catalog/public-api';

const UNIT: CompanySerialUnit = {
  id: 'u-1',
  companyId: 'e-1',
  itemId: 'p-1',
  serial: 'SN-2026-0001',
  imei: '356789012345678',
  locationId: null,
  status: 'disponible',
  metadata: {},
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('CompanySerialModalComponent', () => {
  let fixture: ComponentFixture<CompanySerialModalComponent>;

  const setup = (item: CompanySerialUnit | null = null) => {
    TestBed.configureTestingModule({ imports: [CompanySerialModalComponent] });
    fixture = TestBed.createComponent(CompanySerialModalComponent);
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('mode', item ? 'edit' : 'create');
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe precargar la serie al editar', () => {
    const fixture = setup(UNIT);
    const form = fixture.componentInstance.form;

    expect(form.controls.serial.value).toBe('SN-2026-0001');
    expect(form.controls.imei.value).toBe('356789012345678');
    expect(form.controls.status.value).toBe('disponible');
  });

  it('debe emitir la serie normalizada', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const saved: CompanySerialUnitFormValue[] = [];
    component.save.subscribe((value) => saved.push(value));

    component.form.setValue({
      serial: 'SN-2026-0002',
      imei: '356789012345679',
      locationId: '',
      status: 'disponible',
    });
    component.submit();

    expect(saved).toEqual([
      {
        serial: 'SN-2026-0002',
        imei: '356789012345679',
        locationId: '',
        status: 'disponible',
      },
    ]);
  });
});
