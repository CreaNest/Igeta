import { Hono } from 'hono';
import type { ReviewView } from '../../shared/types.js';
import type { Deps } from '../deps.js';
import { applyReport, isRateLimited, parseReviewSort, REVIEW_PAGE_SIZE, sortReviews, validateReviewInput } from '../domain/reviews.js';
import type { ReviewRecord } from '../store.js';

const NOT_FOUND = { errors: { form: '店舗が見つかりません' } };

export function toReviewView(review: ReviewRecord): ReviewView {
  return { id: review.id, nickname: review.nickname, rating: review.rating, body: review.body, createdAt: review.createdAt };
}

/** FN_2 レビュー */
export function reviewRoutes(deps: Deps): Hono {
  const app = new Hono();
  const { store } = deps;

  app.get('/shops/:id/reviews', (c) => {
    const shopId = c.req.param('id');
    if (!store.shops.has(shopId)) return c.json(NOT_FOUND, 404);
    const offset = Math.max(0, Number(c.req.query('offset')) || 0);
    const limit = Math.min(REVIEW_PAGE_SIZE, Math.max(1, Number(c.req.query('limit')) || REVIEW_PAGE_SIZE));
    const sorted = sortReviews(store.publicReviews(shopId), parseReviewSort(c.req.query('sort')));
    return c.json({ items: sorted.slice(offset, offset + limit).map(toReviewView), total: sorted.length });
  });

  app.post('/shops/:id/reviews', async (c) => {
    const shopId = c.req.param('id');
    if (!store.shops.has(shopId)) return c.json(NOT_FOUND, 404);
    const result = validateReviewInput(await c.req.json().catch(() => ({})));
    if (!result.ok) return c.json({ errors: result.errors }, 400);
    const now = deps.clock.now();
    if (isRateLimited(store.reviews.values(), shopId, result.value.nickname, now)) {
      return c.json({ errors: { form: '同じ店舗へのレビューは24時間に1件までです' } }, 409);
    }
    const review: ReviewRecord = {
      id: store.nextId('r'),
      shopId,
      ...result.value,
      createdAt: now.toISOString(),
      reportCount: 0,
      status: 'public',
    };
    store.reviews.set(review.id, review);
    return c.json(toReviewView(review), 201);
  });

  app.post('/reviews/:id/reports', (c) => {
    const review = store.reviews.get(c.req.param('id'));
    if (!review) return c.json({ errors: { form: 'レビューが見つかりません' } }, 404);
    const reported = review.status === 'public' ? applyReport(review) : review;
    store.reviews.set(reported.id, reported);
    return c.json({ hidden: reported.status !== 'public' });
  });

  return app;
}
