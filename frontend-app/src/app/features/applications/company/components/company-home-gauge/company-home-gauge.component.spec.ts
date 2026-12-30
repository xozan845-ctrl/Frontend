import { TestBed } from '@angular/core/testing';
import CompanyHomeGaugeComponent from './company-home-gauge.component';

describe('CompanyHomeGaugeComponent', () => {
  const setup = async (percent: number, detail = '') => {
    await TestBed.configureTestingModule({
      imports: [CompanyHomeGaugeComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyHomeGaugeComponent);
    fixture.componentRef.setInput('percent', percent);
    fixture.componentRef.setInput('detail', detail);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe renderizar el porcentaje y detalle accesibles', async () => {
    const fixture = await setup(72, '4 de 5 pedidos cobrados');
    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('72%');
    expect(root.textContent).toContain('4 de 5 pedidos cobrados');
    expect(root.querySelector('[role="img"]')?.getAttribute('aria-label')).toContain('72%');
    expect(root.querySelector('circle.gauge-value')?.getAttribute('stroke-dasharray')).toBe(
      '72 28',
    );
  });

  it('debe acotar porcentajes fuera de rango y aplicar tono', async () => {
    const lowFixture = await setup(-5);
    expect(lowFixture.nativeElement.textContent).toContain('0%');
    expect(lowFixture.nativeElement.querySelector('circle.gauge-low')).not.toBeNull();
    TestBed.resetTestingModule();
    const highFixture = await setup(130);
    expect(highFixture.nativeElement.textContent).toContain('100%');
    expect(highFixture.nativeElement.querySelector('circle.gauge-mid')).toBeNull();
  });
});
