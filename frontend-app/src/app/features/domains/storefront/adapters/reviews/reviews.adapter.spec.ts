import { adaptReviewFromBackend, adaptReviewPageFromBackend } from './reviews.adapter';

describe('reviews.adapter', () => {
  it('normaliza una reseña verificada del backend', () => {
    const review = adaptReviewFromBackend({
      id: 'r-1',
      item_id: 'p-1',
      calificacion: 5,
      titulo: 'Excelente',
      comentario: 'Muy bueno',
      compra_verificada: true,
      creado_en: '2026-01-02T10:00:00Z',
    });

    expect(review).toMatchObject({
      id: 'r-1',
      productId: 'p-1',
      rating: 5,
      title: 'Excelente',
      verifiedPurchase: true,
      authorName: 'Cliente',
    });
  });

  it('tolera reseñas inválidas y normaliza la página', () => {
    expect(adaptReviewFromBackend(null)).toBeNull();
    expect(adaptReviewFromBackend({ item_id: 'p-1' })).toBeNull();

    const page = adaptReviewPageFromBackend({
      items: [{ id: 'r-1', calificacion: 4 }],
      total: 3,
      promedio: 4.5,
    });
    expect(page).toEqual({
      items: [
        expect.objectContaining({
          id: 'r-1',
          rating: 4,
          verifiedPurchase: false,
        }),
      ],
      total: 3,
      average: 4.5,
    });
    expect(adaptReviewPageFromBackend(null)).toEqual({ items: [], total: 0, average: 0 });
    expect(
      adaptReviewPageFromBackend({ data: [{ id: 'r-2', calificacion: '3', estado: null }] }),
    ).toMatchObject({ items: [{ id: 'r-2', rating: 3 }], total: 1, average: 3 });
    expect(adaptReviewPageFromBackend({ items: 'x' })).toEqual({
      items: [],
      total: 0,
      average: 0,
    });
  });
});
