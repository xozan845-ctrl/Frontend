import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { VendorOffersStore } from './vendor-offers.store';
import {
  VENDOR_OFFER_REPOSITORY,
  VendorOfferRepository,
} from '../../repositories/vendor-offer.repository';
import { NotificationService } from '@core/services/notification/notification.service';
import { VendorOffer } from '../../models/vendor-offer.model';

const offer: VendorOffer = {
  id: 'of-1',
  storeId: 't-1',
  productId: 'p-1',
  sku: 'SKU-001',
  productName: 'Teclado Mecánico',
  basePrice: 1000,
  salePrice: 1150,
  participacionEmpresaPorcentaje: null,
  stock: 10,
  status: 'activa',
  createdAt: '2026-10-21T00:00:00.000Z',
};

describe('VendorOffersStore', () => {
  let repo: VendorOfferRepository;
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };

  const setup = () => {
    repo = {
      listOffers: vi.fn((page: number, limit: number) =>
        of({ items: [offer], total: 1, page, limit, pages: 1 }),
      ),
      updatePrice: vi.fn(() => of({ ...offer, salePrice: 1250 })),
      publishOffer: vi.fn(() => of(offer)),
    };
    TestBed.configureTestingModule({
      providers: [
        VendorOffersStore,
        { provide: VENDOR_OFFER_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(VendorOffersStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe iniciar sin ofertas', () => {
    const store = setup();

    expect(store.offers()).toEqual([]);
    expect(store.total()).toBe(0);
    expect(store.hasOffers()).toBe(false);
  });

  it('debe cargar una página de ofertas', async () => {
    const store = setup();

    store.loadPage(1);

    await vi.waitFor(() => expect(store.offers()).toEqual([offer]));
    expect(repo.listOffers).toHaveBeenCalledWith(1, 20);
    expect(store.loading()).toBe(false);
    expect(store.pages()).toBe(1);
    expect(store.isFirstPage()).toBe(true);
    expect(store.isLastPage()).toBe(true);
  });

  it('debe recargar la página actual', async () => {
    const store = setup();
    store.loadPage(2);
    await vi.waitFor(() => expect(repo.listOffers).toHaveBeenCalledWith(2, 20));

    store.refresh();

    await vi.waitFor(() => expect(repo.listOffers).toHaveBeenCalledTimes(2));
    expect(repo.listOffers).toHaveBeenLastCalledWith(2, 20);
  });

  it('debe registrar el error al cargar sin mensaje', async () => {
    const store = setup();
    vi.mocked(repo.listOffers).mockReturnValue(throwError(() => new Error('')));

    store.loadPage(1);

    await vi.waitFor(() => expect(store.error()).toBe('No se pudieron cargar tus ofertas.'));
    expect(store.loading()).toBe(false);
    expect(notification.showError).toHaveBeenCalled();
  });

  it('debe actualizar el precio de reventa y reemplazar la fila', async () => {
    const store = setup();
    store.loadPage(1);
    await vi.waitFor(() => expect(store.offers()).toEqual([offer]));

    store.updatePrice({ offerId: 'of-1', salePrice: 1250, participacionEmpresaPorcentaje: 15 });

    await vi.waitFor(() => expect(store.offers()[0]?.salePrice).toBe(1250));
    expect(repo.updatePrice).toHaveBeenCalledWith('of-1', 1250, 15);
    expect(store.offers()[0]?.salePrice).toBe(1250);
    expect(store.savingId()).toBeNull();
    expect(notification.showSuccess).toHaveBeenCalledWith('Precio de reventa actualizado.');
  });

  it('debe registrar el error al actualizar el precio de reventa sin mensaje', async () => {
    const store = setup();
    vi.mocked(repo.updatePrice).mockReturnValue(throwError(() => new Error('')));

    store.updatePrice({ offerId: 'of-1', salePrice: 1250 });

    await vi.waitFor(() =>
      expect(store.error()).toBe('No se pudo actualizar el precio de reventa.'),
    );
    expect(store.savingId()).toBeNull();
  });

  it('debe limpiar el error y reiniciar el estado', async () => {
    const store = setup();
    vi.mocked(repo.listOffers).mockReturnValue(throwError(() => new Error('boom')));
    store.loadPage(1);
    await vi.waitFor(() => expect(store.error()).toBe('boom'));

    store.clearError();
    expect(store.error()).toBeNull();

    store.reset();
    expect(store.offers()).toEqual([]);
    expect(store.page()).toBe(1);
  });
});
