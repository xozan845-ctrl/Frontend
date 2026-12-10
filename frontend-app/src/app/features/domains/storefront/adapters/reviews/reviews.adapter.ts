import type { Review, ReviewPage } from '../../models/review.model';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function toNumber(value: unknown): number {
  const parsed = typeof value === 'string' ? Number(value) : value;
  return typeof parsed === 'number' && Number.isFinite(parsed) ? parsed : 0;
}

/** Normaliza una reseña del backend; `null` si no tiene id. */
export function adaptReviewFromBackend(raw: unknown): Review | null {
  if (!isRecord(raw)) return null;
  const id = toText(raw['id']);
  if (!id) return null;

  return {
    id,
    productId: toText(
      raw['item_id'] ?? raw['producto_id'] ?? raw['product_id'] ?? raw['productId'],
    ),
    authorName: toText(raw['autor_nombre'] ?? raw['author_name'], 'Cliente'),
    rating: toNumber(raw['calificacion'] ?? raw['rating']),
    title: toText(raw['titulo'] ?? raw['title']),
    comment: toText(raw['comentario'] ?? raw['comment']),
    date: toText(raw['creado_en'] ?? raw['created_at'] ?? raw['date']),
    verifiedPurchase: raw['compra_verificada'] === true,
  };
}

/** Normaliza la página pública de reseñas (`items`, `total`, `promedio`). */
export function adaptReviewPageFromBackend(response: unknown): ReviewPage {
  if (!isRecord(response)) return { items: [], total: 0, average: 0 };

  const rawItems = Array.isArray(response['items'])
    ? response['items']
    : Array.isArray(response['data'])
      ? response['data']
      : [];
  const items = rawItems
    .map(adaptReviewFromBackend)
    .filter((review): review is Review => review !== null);
  const total = toNumber(response['total']) || items.length;
  const average =
    toNumber(response['promedio'] ?? response['average']) ||
    (items.length > 0
      ? Math.round((items.reduce((sum, review) => sum + review.rating, 0) / items.length) * 10) / 10
      : 0);

  return { items, total, average };
}
