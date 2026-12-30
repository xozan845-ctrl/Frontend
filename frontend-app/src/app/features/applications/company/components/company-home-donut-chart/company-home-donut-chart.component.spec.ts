import { TestBed } from '@angular/core/testing';
import CompanyHomeDonutChartComponent from './company-home-donut-chart.component';

describe('CompanyHomeDonutChartComponent', () => {
  const setup = async (segments: readonly { label: string; value: number; share: number }[]) => {
    await TestBed.configureTestingModule({
      imports: [CompanyHomeDonutChartComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(CompanyHomeDonutChartComponent);
    fixture.componentRef.setInput('segments', segments);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('debe renderizar la dona accesible con segmentos y leyenda', async () => {
    const fixture = await setup([
      { label: 'Centro', value: 1200, share: 66.7 },
      { label: 'Norte', value: 600, share: 33.3 },
    ]);
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('circle.donut-segment').length).toBe(2);
    expect(root.textContent).toContain('Centro');
    expect(root.textContent).toContain('Norte');
    expect(root.querySelector('[role="img"]')?.getAttribute('aria-label')).toContain('Centro');
  });

  it('debe mostrar el anillo vacío cuando no hay segmentos', async () => {
    const fixture = await setup([]);
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('circle.donut-segment').length).toBe(0);
    expect(root.querySelector('circle.donut-track')).not.toBeNull();
    expect(root.querySelector('[role="img"]')?.getAttribute('aria-label')).toContain('Sin datos');
  });
});
