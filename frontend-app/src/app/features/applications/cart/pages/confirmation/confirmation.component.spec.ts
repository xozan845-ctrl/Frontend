import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SeoService } from '@core/services/seo/seo.service';
import { ProductStore } from '@domains/storefront/public-api';
import { ORDER_REPOSITORY } from '../../repositories/order.repository';
import { ConfirmationComponent } from './confirmation.component';

const order = {
  id: 'ord-1',
  orderNumber: 'ORD-123456',
  status: 'creada',
  total: 2760,
  createdAt: '2026-10-08T10:00:00.000Z',
};

describe('ConfirmationComponent', () => {
  const seo = { setPage: vi.fn(), reset: vi.fn() };
  const orderRepo = {
    createOrder: vi.fn(),
    getOrder: vi.fn(() => of(order)),
  };

  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmationComponent],
      providers: [
        provideRouter([]),
        { provide: SeoService, useValue: seo },
        { provide: ProductStore, useValue: { storeId: () => 'tienda-1' } },
        { provide: ORDER_REPOSITORY, useValue: orderRepo },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ConfirmationComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    orderRepo.getOrder.mockReturnValue(of(order));
    sessionStorage.clear();
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    vi.useRealTimers();
    sessionStorage.clear();
  });

  it('debe mostrar estado pendiente cuando la orden aún está creada', async () => {
    sessionStorage.setItem('ecom_last_order', JSON.stringify(order));

    const fixture = await setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Pedido');
    expect(text).toContain('Recibido');
    expect(text).toMatch(/pendiente de confirmación/i);
    expect(text).toContain('ORD-123456');
    expect(text).toContain('Creada');
    expect(text).toContain('C$2,760.00');
    expect(text).not.toContain('Orden');
    expect(text).not.toContain('Confirmada');
    expect(text).not.toContain('Transacción Completada');
    expect(seo.setPage).toHaveBeenCalledWith(
      'Pedido recibido',
      'Tu pedido está pendiente de confirmación de stock y pago.',
    );
  });

  it('debe mostrar la confirmación cuando la orden ya está pagada', async () => {
    sessionStorage.setItem('ecom_last_order', JSON.stringify({ ...order, status: 'pagada' }));

    const fixture = await setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('ORD-123456');
    expect(text).toContain('Pagada');
    expect(text).toContain('Confirmada');
    expect(text).toContain('Transacción Completada');
    expect(seo.setPage).toHaveBeenCalledWith(
      'Pedido confirmado',
      'Tu pedido en Quantum Store fue confirmado.',
    );
  });

  it('debe mostrar el pedido cancelado cuando falla la reserva de stock', async () => {
    sessionStorage.setItem('ecom_last_order', JSON.stringify({ ...order, status: 'cancelada' }));

    const fixture = await setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(text).toContain('Cancelado');
    expect(text).toContain('Sin Confirmar');
    expect(text).toContain('Cancelada');
    expect(text).not.toContain('Transacción Completada');
    expect(seo.setPage).toHaveBeenCalledWith('Pedido cancelado', 'No se pudo confirmar tu pedido.');
  });

  it('debe actualizar la vista al pasar de pendiente a pagada', async () => {
    vi.useFakeTimers();
    sessionStorage.setItem('ecom_last_order', JSON.stringify(order));
    orderRepo.getOrder.mockReturnValue(of({ ...order, status: 'pagada' }));

    const fixture = await setup();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Recibido');
    expect(orderRepo.getOrder).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(2000);
    fixture.detectChanges();

    expect(orderRepo.getOrder).toHaveBeenCalledWith('ord-1');
    expect(element.textContent).toContain('Confirmada');
    expect(seo.setPage).toHaveBeenCalledWith(
      'Pedido confirmado',
      'Tu pedido en Quantum Store fue confirmado.',
    );
    fixture.destroy();
  });

  it('debe mostrar el estado vacío cuando no hay orden reciente', async () => {
    const fixture = await setup();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Sin orden');
  });
});
