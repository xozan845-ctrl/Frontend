import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import LoyaltyProgramComponent from './loyalty-program.component';
import { LoyaltyProgramStore } from '../../state/loyalty-program/loyalty-program.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';

describe('LoyaltyProgramComponent', () => {
  const setup = async () => {
    const repository = {
      list: vi.fn(() => of([{ id: 'p-1', nombre: 'Club' }])),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({})),
      action: vi.fn(() => of({})),
    };
    await TestBed.configureTestingModule({
      imports: [LoyaltyProgramComponent],
      providers: [
        LoyaltyProgramStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repository },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(LoyaltyProgramComponent);
    fixture.detectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.store.loading()).toBe(false));
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('pinta el formulario del programa', async () => {
    const fixture = await setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Programa de fidelización');
    expect(text).toContain('Puntos por unidad de moneda');
  });
});
