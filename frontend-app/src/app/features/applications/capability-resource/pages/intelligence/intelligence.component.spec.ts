import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import IntelligenceComponent from './intelligence.component';
import { IntelligenceStore } from '../../state/intelligence/intelligence.store';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';

describe('IntelligenceComponent', () => {
  const setup = async () => {
    const repository = {
      list: vi.fn(() => of([{ demanda: 12, tendencia: 'alza' }])),
      options: vi.fn(() => of([])),
      create: vi.fn(() => of({})),
      action: vi.fn(() => of({})),
    };
    await TestBed.configureTestingModule({
      imports: [IntelligenceComponent],
      providers: [
        IntelligenceStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useValue: repository },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(IntelligenceComponent);
    fixture.detectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.store.loading()).toBe(false));
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('pinta los paneles y sus métricas', async () => {
    const fixture = await setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Inteligencia');
    expect(text).toContain('Resumen del negocio');
    expect(text).toContain('demanda');
  });
});
