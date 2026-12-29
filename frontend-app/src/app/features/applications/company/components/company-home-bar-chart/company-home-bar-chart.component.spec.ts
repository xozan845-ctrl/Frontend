import { TestBed } from '@angular/core/testing';
import CompanyHomeBarChartComponent from './company-home-bar-chart.component';

describe('CompanyHomeBarChartComponent', () => {
  const setup = async (items: readonly { label: string; value: number }[]) => {
    await TestBed.configureTestingModule({
      imports: [CompanyHomeBarChartComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyHomeBarChartComponent);
    fixture.componentRef.setInput('items', items);
    fixture.componentRef.setInput('title', 'Ventas por negocio');
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe renderizar barras con etiqueta accesible y valores', async () => {
    const fixture = await setup([
      { label: 'Centro', value: 1200 },
      { label: 'Norte', value: 600 },
    ]);
    const list = fixture.nativeElement.querySelector('ul[role="img"]');
    expect(list?.getAttribute('aria-label')).toContain('Centro');
    expect(fixture.nativeElement.querySelectorAll('li').length).toBe(2);
  });

  it('debe mostrar el estado vacío', async () => {
    const fixture = await setup([]);
    expect(fixture.nativeElement.textContent).toContain('Sin datos');
  });
});
