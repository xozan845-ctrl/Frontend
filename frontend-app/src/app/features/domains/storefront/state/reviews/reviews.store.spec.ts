import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { NotificationService } from '@core/services/notification/notification.service';
import { REVIEW_REPOSITORY } from '../../repositories/review.repository';
import type { Review } from '../../models/review.model';
import { ReviewsStore } from './reviews.store';

const REVIEW: Review = {
  id: 'r-1',
  productId: 'p-1',
  authorName: 'Cliente',
  rating: 5,
  title: 'Excelente',
  comment: 'Muy bueno',
  date: '2026-01-02T10:00:00Z',
  verifiedPurchase: true,
};

describe('ReviewsStore', () => {
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const repo = {
    listPublic: vi.fn(() => of({ items: [REVIEW], total: 1, average: 5 })),
    create: vi.fn(() => of(REVIEW)),
  };

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        ReviewsStore,
        { provide: REVIEW_REPOSITORY, useValue: repo },
        { provide: NotificationService, useValue: notification },
      ],
    });
    return TestBed.inject(ReviewsStore);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.resetTestingModule();
  });

  it('debe iniciar sin reseñas', () => {
    const store = setup();
    expect(store.getAverageRating('p-1')).toBe(0);
  });

  it('debe cargar reseñas públicas y su resumen', async () => {
    const store = setup();
    await store.load('p-1');

    expect(store.getReviewsByProductId('p-1')).toHaveLength(1);
    expect(store.getAverageRating('p-1')).toBe(5);
    expect(store.getReviewsByProductId('p-1')[0].verifiedPurchase).toBe(true);
  });

  it('debe publicar una reseña y actualizar el resumen', async () => {
    const store = setup();
    await store.load('p-1');

    expect(await store.addReview({ itemId: 'p-1', rating: 4, comment: 'Bueno' })).toBe(true);
    expect(store.getReviewsByProductId('p-1')).toHaveLength(2);
    expect(notification.showSuccess).toHaveBeenCalled();
  });

  it('debe reportar errores de carga y publicación', async () => {
    repo.listPublic.mockReturnValueOnce(throwError(() => new Error('sin red')));
    const store = setup();
    await store.load('p-1');

    repo.create.mockReturnValueOnce(throwError(() => new Error('sin compra')));
    expect(await store.addReview({ itemId: 'p-1', rating: 4, comment: 'Bueno' })).toBe(false);
    expect(notification.showError).toHaveBeenCalledWith('sin compra');
  });
});
