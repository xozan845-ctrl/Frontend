import { TestBed } from '@angular/core/testing';
import CompanyHomeLineChartComponent from './company-home-line-chart.component';

describe('CompanyHomeLineChartComponent', () => {
  const setup = async (points: readonly { label: string; value: number }[]) => {
    await TestBed.configureTestingModule({
      imports: [CompanyHomeLineChartComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyHomeLineChartComponent);
    fixture.componentRef.setInput('points', points);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe renderizar un SVG accesible con la serie', async () => {
    const fixture = await setup([
      { label: '12-01', value: 100 },
      { label: '12-02', value: 250 },
    ]);
    const svg = fixture.nativeElement.querySelector('svg[role="img"]') as SVGSVGElement | null;
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('aria-label')).toContain('12-01');
    expect(svg?.getAttribute('aria-label')).toContain('12-02');
    expect(fixture.nativeElement.querySelectorAll('circle').length).toBe(2);
  });

  it('debe mostrar el vacío cuando no hay puntos', async () => {
    const fixture = await setup([]);
    expect(
      fixture.nativeElement.querySelector('[data-testid="home-line-chart-empty"]'),
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelector('svg')).toBeNull();
  });
});
