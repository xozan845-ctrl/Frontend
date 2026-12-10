import { adaptReviewPageFromBackend } from './reviews.adapter';

describe('reviews.contract', () => {
  it('debe interpretar GET /tienda/items/:id/resenas', () => {
    const page = adaptReviewPageFromBackend({
      items: [
        {
          id: 'r-1',
          empresa_id: 'e-1',
          item_id: 'p-1',
          comprador_id: 'c-1',
          calificacion: 5,
          titulo: 'Buenísimo',
          comentario: 'Cumplió lo prometido.',
          estado: 'publicada',
          compra_verificada: true,
          order_id: 'o-1',
          creado_en: '2026-01-02T10:00:00Z',
          actualizado_en: '2026-01-02T10:00:00Z',
        },
      ],
      total: 1,
      promedio: 5,
      pagina: 1,
      limite: 20,
      paginas: 1,
    });

    expect(page.items[0]).toMatchObject({ verifiedPurchase: true, rating: 5 });
    expect(page.average).toBe(5);
  });
});
