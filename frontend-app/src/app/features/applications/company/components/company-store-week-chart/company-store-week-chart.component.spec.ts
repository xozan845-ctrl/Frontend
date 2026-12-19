import { TestBed } from '@angular/core/testing';
import CompanyStoreWeekChartComponent from './company-store-week-chart.component';
import type { StoreWeekSales } from '@domains/company-sales/public-api';

const sales: StoreWeekSales = {
  total: 300,
  count: 2,
  days: [
    { label: 'Sáb', dayStart: 1, amount: 0 },
    { label: 'Dom', dayStart: 2, amount: 100 },
    { label: 'Lun', dayStart: 3, amount: 0 },
    { label: 'Mar', dayStart: 4, amount: 0 },
    { label: 'Mié', dayStart: 5, amount: 0 },
    { label: 'Jue', dayStart: 6, amount: 0 },
    { label: 'Vie', dayStart: 7, amount: 200 },
  ],
};

describe('CompanyStoreWeekChartComponent', () => {
  const setup = (data: StoreWeekSales = sales) => {
    TestBed.configureTestingModule({ imports: [CompanyStoreWeekChartComponent] });
    const fixture = TestBed.createComponent(CompanyStoreWeekChartComponent);
    fixture.componentRef.setInput('sales', data);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('debe mostrar el total de la semana cuando recibe las ventas', () => {
    const element = setup();

    expect(
      element.querySelector('[data-testid="company-store-week-total"]')?.textContent,
    ).toContain('300');
  });

  it('debe mostrar la cantidad de ventas debajo del total cuando hay dos ventas', () => {
    const element = setup();

    expect(
      element.querySelector('[data-testid="company-store-week-count"]')?.textContent?.trim(),
    ).toBe('2 ventas');
  });

  it('debe usar singular cuando hay una sola venta', () => {
    const element = setup({ ...sales, count: 1 });

    expect(
      element.querySelector('[data-testid="company-store-week-count"]')?.textContent?.trim(),
    ).toBe('1 venta');
  });

  it('debe dibujar una barra por día cuando hay siete días', () => {
    const element = setup();

    expect(element.querySelectorAll('rect')).toHaveLength(7);
  });

  it('debe exponer un resumen accesible del gráfico cuando se renderiza', () => {
    const element = setup();

    expect(element.querySelector('svg')?.getAttribute('aria-label')).toContain(
      'Ventas de los últimos 7 días',
    );
    expect(element.querySelector('svg')?.getAttribute('aria-label')).toContain('2 ventas');
  });
});
