import { randomUUID } from 'node:crypto';
import { Hono, type MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { AdminReviewView } from '../../shared/types.js';
import { jstDate } from '../clock.js';
import type { Deps } from '../deps.js';
import { LOGIN_MESSAGE } from '../domain/admin-auth.js';
import { sortListings, validateListingInput } from '../domain/listings.js';
import { sortForAdmin } from '../domain/reviews.js';
import { isDuplicateShop, validateShopInput } from '../domain/shops.js';
import type { ListingRecord, ShopRecord } from '../store.js';
import { toReviewView } from './reviews.js';

const COOKIE = 'um_admin';

/** FN_4 運営管理。ログイン以外は全てセッションが要る */
export function adminRoutes(deps: Deps): Hono {
  const app = new Hono();
  const { store } = deps;

  app.post('/admin/login', async (c) => {
    const body = await c.req.json().catch(() => ({}));
    const passcode = typeof body.passcode === 'string' ? body.passcode : '';
    const result = deps.guard.attempt(passcode, deps.clock.now());
    if (result !== 'ok') {
      const status = { empty: 400, wrong: 401, locked: 429 } as const;
      return c.json({ errors: { passcode: LOGIN_MESSAGE[result] } }, status[result]);
    }
    const token = randomUUID();
    deps.sessions.add(token);
    setCookie(c, COOKIE, token, { httpOnly: true, sameSite: 'Lax', path: '/' });
    return c.json({ ok: true });
  });

  app.post('/admin/logout', (c) => {
    deps.sessions.delete(getCookie(c, COOKIE) ?? '');
    deleteCookie(c, COOKIE, { path: '/' });
    return c.body(null, 204);
  });

  const requireAdmin: MiddlewareHandler = async (c, next) => {
    if (!deps.sessions.has(getCookie(c, COOKIE) ?? '')) return c.json({ errors: { form: 'ログインしてください' } }, 401);
    await next();
  };
  app.use('/admin/session', requireAdmin);
  app.use('/admin/reviews/*', requireAdmin);
  app.use('/admin/reviews', requireAdmin);
  app.use('/admin/listings/*', requireAdmin);
  app.use('/admin/listings', requireAdmin);
  app.use('/admin/shops', requireAdmin);

  app.get('/admin/session', (c) => c.json({ ok: true }));

  // レビュー管理
  app.get('/admin/reviews', (c) => {
    const hiddenOnly = c.req.query('hiddenOnly') === '1';
    const reviews = [...store.reviews.values()].filter((r) => !hiddenOnly || r.status !== 'public');
    const items: AdminReviewView[] = sortForAdmin(reviews).map((r) => ({
      ...toReviewView(r),
      shopId: r.shopId,
      shopName: store.shops.get(r.shopId)?.name ?? '',
      reportCount: r.reportCount,
      status: r.status,
    }));
    return c.json(items);
  });

  app.post('/admin/reviews/:id/hide', (c) => {
    const review = store.reviews.get(c.req.param('id'));
    if (!review) return c.json({ errors: { form: 'レビューが見つかりません' } }, 404);
    store.reviews.set(review.id, { ...review, status: 'hidden_admin' });
    return c.json({ ok: true });
  });

  app.post('/admin/reviews/:id/restore', (c) => {
    const review = store.reviews.get(c.req.param('id'));
    if (!review) return c.json({ errors: { form: 'レビューが見つかりません' } }, 404);
    store.reviews.set(review.id, { ...review, status: 'public', reportCount: 0 });
    return c.json({ ok: true });
  });

  // 通販リンク管理
  app.get('/admin/listings', (c) => {
    const now = deps.clock.now();
    return c.json(sortListings([...store.listings.values()], 'new').map((l) => store.listingView(l, now)));
  });

  app.post('/admin/listings', async (c) => {
    const result = validateListingInput(await c.req.json().catch(() => ({})), {
      uniformIds: store.uniforms.map((u) => u.id),
      shopIds: [...store.shops.keys()],
    });
    if (!result.ok) return c.json({ errors: result.errors }, 400);
    if ([...store.listings.values()].some((l) => l.url === result.value.url)) {
      return c.json({ errors: { url: 'このURLはすでに登録されています' } }, 409);
    }
    const now = deps.clock.now();
    const listing: ListingRecord = {
      id: store.nextId('l'),
      ...result.value,
      lastCheckedOn: jstDate(now),
      status: 'active',
      createdAt: now.toISOString(),
    };
    store.listings.set(listing.id, listing);
    return c.json(store.listingView(listing, now), 201);
  });

  app.post('/admin/listings/:id/check', (c) => updateListing(c.req.param('id'), (l) => ({ ...l, lastCheckedOn: jstDate(deps.clock.now()) })));
  app.post('/admin/listings/:id/end', (c) => updateListing(c.req.param('id'), (l) => ({ ...l, status: 'ended' })));

  function updateListing(id: string, change: (listing: ListingRecord) => ListingRecord): Response {
    const listing = store.listings.get(id);
    if (!listing) return Response.json({ errors: { form: '通販リンクが見つかりません' } }, { status: 404 });
    if (listing.status === 'ended') return Response.json({ errors: { form: '販売終了の通販リンクは変更できません' } }, { status: 409 });
    store.listings.set(id, change(listing));
    return Response.json({ ok: true });
  }

  // 店舗登録
  app.post('/admin/shops', async (c) => {
    const result = validateShopInput(await c.req.json().catch(() => ({})), {
      prefCodes: store.prefectures.map((p) => p.code),
      teamIds: store.teams.map((t) => t.id),
    });
    if (!result.ok) return c.json({ errors: result.errors }, 400);
    if (isDuplicateShop(result.value, store.shops.values())) {
      return c.json({ errors: { form: '同じ店舗名・住所の店舗がすでに登録されています' } }, 409);
    }
    const shop: ShopRecord = { id: store.nextId('s'), ...result.value, uniformIds: [], createdAt: deps.clock.now().toISOString() };
    store.shops.set(shop.id, shop);
    return c.json({ id: shop.id }, 201);
  });

  return app;
}
