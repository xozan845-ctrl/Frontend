import { TestBed } from '@angular/core/testing';
import CompanyHomeKpiCardComponent from './company-home-kpi-card.component';

describe('CompanyHomeKpiCardComponent', () => {
  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CompanyHomeKpiCardComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyHomeKpiCardComponent);
    fixture.componentRef.setInput('testId', 'home-kpi-test');
    fixture.componentRef.setInput('label', 'Ventas');
    fixture.componentRef.setInput('value', 1234.5);
    fixture.componentRef.setInput('money', true);
    fixture.componentRef.setInput('hint', 'del periodo');
    fixture.componentRef.setInput('icon', 'fa-solid fa-sack-dollar');
    fixture.componentRef.setInput('tone', 'emerald');
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe renderizar etiqueta, valor monetario y pista', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[data-testid="home-kpi-test"]')?.textContent).toContain('Ventas');
    expect(host.querySelector('[data-testid="home-kpi-test-value"]')?.textContent).toContain('C$');
    expect(host.textContent).toContain('del periodo');
  });

  it('debe renderizar valores no monetarios sin formato de moneda', async () => {
    const fixture = await setup();
    fixture.componentRef.setInput('money', false);
    fixture.componentRef.setInput('value', 7);
    fixture.detectChanges();
    const value = fixture.nativeElement.querySelector('[data-testid="home-kpi-test-value"]');
    expect(value?.textContent?.trim()).toBe('7');
  });
});
