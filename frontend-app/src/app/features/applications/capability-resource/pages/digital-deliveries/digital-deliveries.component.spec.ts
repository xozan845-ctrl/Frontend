import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import DigitalDeliveriesComponent from './digital-deliveries.component';
import { DigitalDeliveriesStore } from '../../state/digital-deliveries/digital-deliveries.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';

describe('DigitalDeliveriesComponent', () => {
  const setup = async () => {
    const repository = {
      list: vi.fn(() => of([{ id: 'd-1', token: 'tok-123', sku: 'SKU-1', estado: 'activo' }])),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({})),
      action: vi.fn(() => of({})),
    };
    await TestBed.configureTestingModule({
      imports: [DigitalDeliveriesComponent],
      providers: [
        DigitalDeliveriesStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repository },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(DigitalDeliveriesComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('pinta el buscador de orden', async () => {
    const fixture = await setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Entregas digitales');
  });
});
