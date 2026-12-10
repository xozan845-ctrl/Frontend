import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReviewsStore, WishlistStore, type Product } from '@domains/storefront/public-api';
import { WishlistPageStore } from './wishlist-page.store';

const PRODUCT: Product = {
  id: 1,
  itemId: 'item-1',
  name: 'Producto',
  description: '',
  price: 10,
  imageUrl: '',
  category: 'General',
  stock: 1,
};

describe('WishlistPageStore', () => {
  const wishlist = { items: signal([PRODUCT]) };
  const reviews = {
    getAverageRating: vi.fn(() => 4.5),
    getReviewsByProductId: vi.fn(() => [{ id: 'r-1' }]),
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        WishlistPageStore,
        { provide: WishlistStore, useValue: wishlist },
        { provide: ReviewsStore, useValue: reviews },
      ],
    });
    return TestBed.inject(WishlistPageStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe combinar cada producto con su calificación', () => {
    const store = setup();

    expect(store.wishlistVms()).toEqual([{ product: PRODUCT, avgRating: 4.5, reviewCount: 1 }]);
    expect(reviews.getAverageRating).toHaveBeenCalledWith('item-1');
  });
});
