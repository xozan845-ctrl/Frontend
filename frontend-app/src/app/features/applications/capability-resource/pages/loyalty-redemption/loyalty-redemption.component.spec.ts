import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import LoyaltyRedemptionComponent from './loyalty-redemption.component';
import { LoyaltyRedemptionStore } from '../../state/loyalty-redemption/loyalty-redemption.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';

describe('LoyaltyRedemptionComponent', () => {
  const setup = async () => {
    const repository = {
      list: vi.fn((endpoint: string) =>
        endpoint.includes('tarjetas')
          ? of([{ id: 't-1', codigo: 'T1', parte_nombre: 'Ana', puntos: 100 }])
          : of([{ id: 'r-1', nombre: 'Café', puntos: 50 }]),
      ),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({ id: 'c-1' })),
      action: vi.fn(() => of({})),
    };
    await TestBed.configureTestingModule({
      imports: [LoyaltyRedemptionComponent],
      providers: [
        LoyaltyRedemptionStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repository },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LoyaltyRedemptionComponent);
    fixture.detectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.store.loading()).toBe(false));
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('pinta tarjetas y recompensas', async () => {
    const fixture = await setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Canjear recompensa');
    expect(text).toContain('T1');
    expect(text).toContain('Café');
  });
});
