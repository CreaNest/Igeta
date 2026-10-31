import { Hono } from 'hono';
import { KIND_LABEL } from '../../shared/types.js';
import { addDays, jstDate } from '../clock.js';
import type { Deps } from '../deps.js';
import { LoginGuard } from '../domain/admin-auth.js';
import { prefectureByName } from '../seed/prefectures.js';
import { loadSample } from '../seed/sample.js';
import type { ListingRecord, ReviewRecord, ShopRecord } from '../store.js';

type Body = Record<string, unknown>;
const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback = 0) => (typeof v === 'number' ? v : fallback);

/** E2E 専用 (E2E=1 のときだけ生える)。名前でデータを入れられるようにし、Gherkin の Given を素直に書けるようにする */
export function testingRoutes(deps: Deps): Hono {
  const app = new Hono();
  const { store } = deps;

  const shopByName = (name: string) => [...store.shops.values()].find((s) => s.name === name);
  const teamByName = (name: string) => store.teams.find((t) => t.name === name);
  const uniformByLabel = (label: string) =>
    store.uniforms.find((u) => `${store.team(u.teamId)?.name} ${u.season} ${KIND_LABEL[u.kind]}` === label);

  app.post('/__test__/reset', async (c) => {
    const body: Body = await c.req.json().catch(() => ({}));
    store.clear();
    deps.clock.reset();
    deps.sessions.clear();
    deps.guard = new LoginGuard(deps.passcode);
    if (body.sample === true) loadSample(store, deps.clock.now());
    return c.json({ ok: true });
  });

  app.post('/__test__/clock', async (c) => {
    const body: Body = await c.req.json();
    deps.clock.advance(num(body.advanceMinutes));
    return c.json({ now: deps.clock.now().toISOString() });
  });

  app.get('/__test__/stats', (c) =>
    c.json({ shops: store.shops.size, reviews: store.reviews.size, listings: store.listings.size }),
  );

  app.post('/__test__/shops', async (c) => {
    const body: Body = await c.req.json();
    const pref = prefectureByName(str(body.pref, '東京都'));
    if (!pref) return c.json({ error: `unknown prefecture ${String(body.pref)}` }, 400);
    const teams = (Array.isArray(body.teams) ? body.teams : []).map((n) => teamByName(str(n)));
    const uniforms = (Array.isArray(body.uniforms) ? body.uniforms : []).map((l) => uniformByLabel(str(l)));
    if (teams.includes(undefined) || uniforms.includes(undefined)) return c.json({ error: 'unknown team or uniform' }, 400);
    const shop: ShopRecord = {
      id: store.nextId('s'),
      name: str(body.name),
      prefCode: pref.code,
      address: str(body.address, `${pref.capital}中央1-1-1`),
      lat: num(body.lat, pref.lat + store.shops.size * 0.01),
      lng: num(body.lng, pref.lng + store.shops.size * 0.01),
      hours: typeof body.hours === 'string' ? body.hours : null,
      phone: typeof body.phone === 'string' ? body.phone : null,
      teamIds: teams.map((t) => t!.id),
      uniformIds: uniforms.map((u) => u!.id),
      createdAt: deps.clock.now().toISOString(),
    };
    store.shops.set(shop.id, shop);
    return c.json({ id: shop.id }, 201);
  });

  app.post('/__test__/reviews', async (c) => {
    const body: Body = await c.req.json();
    const shop = shopByName(str(body.shop));
    if (!shop) return c.json({ error: `unknown shop ${String(body.shop)}` }, 400);
    const review: ReviewRecord = {
      id: store.nextId('r'),
      shopId: shop.id,
      nickname: str(body.nickname),
      rating: num(body.rating, 3),
      body: str(body.body, 'テスト用のレビュー本文です。'),
      createdAt: new Date(deps.clock.now().getTime() - num(body.minutesAgo, 60) * 60_000).toISOString(),
      reportCount: num(body.reportCount),
      status: (str(body.status, 'public') as ReviewRecord['status']),
    };
    store.reviews.set(review.id, review);
    return c.json({ id: review.id }, 201);
  });

  app.post('/__test__/listings', async (c) => {
    const body: Body = await c.req.json();
    const uniform = uniformByLabel(str(body.uniform, '東京ベイユナイテッド 2026 ホーム'));
    const shop = typeof body.shop === 'string' ? shopByName(body.shop) : undefined;
    if (!uniform || (typeof body.shop === 'string' && !shop)) return c.json({ error: 'unknown uniform or shop' }, 400);
    const now = deps.clock.now();
    const id = store.nextId('l');
    const listing: ListingRecord = {
      id,
      uniformId: uniform.id,
      siteName: str(body.siteName, 'ユニフォームストアA'),
      url: str(body.url, `https://store-a.example.com/items/${id}`),
      price: num(body.price, 12980),
      shopId: shop?.id ?? null,
      lastCheckedOn: addDays(jstDate(now), -num(body.checkedDaysAgo)),
      status: body.status === 'ended' ? 'ended' : 'active',
      createdAt: new Date(now.getTime() - num(body.createdMinutesAgo, 60) * 60_000).toISOString(),
    };
    store.listings.set(listing.id, listing);
    return c.json({ id: listing.id }, 201);
  });

  return app;
}
