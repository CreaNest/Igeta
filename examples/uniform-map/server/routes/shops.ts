import { Hono } from 'hono';
import { UNIFORM_KINDS, type ShopDetail } from '../../shared/types.js';
import type { Deps } from '../deps.js';
import { compareShops, KEYWORD_MAX, matchesShop, parseShopQuery } from '../domain/shops.js';
import { sortListings } from '../domain/listings.js';
import { length } from '../domain/text.js';

const NOT_FOUND = { errors: { form: '店舗が見つかりません' } };

/** FN_1 店舗マップ (と、店舗詳細に出す FN_3 のネット販売欄) */
export function shopRoutes(deps: Deps): Hono {
  const app = new Hono();
  const { store } = deps;

  app.get('/prefectures', (c) => c.json(store.prefectures.map(({ code, name, region, lat, lng }) => ({ code, name, region, lat, lng }))));
  app.get('/teams', (c) => c.json(store.teams.map((t) => store.teamView(t))));
  app.get('/uniforms', (c) => c.json(store.uniforms.map((u) => store.uniformView(u.id)!)));

  app.get('/shops', (c) => {
    const query = parseShopQuery(c.req.query(), store.teams.map((t) => t.id));
    if (length(query.q) > KEYWORD_MAX) return c.json({ errors: { q: 'キーワードは50文字以内で入力してください' } }, 400);
    const items = [...store.shops.values()]
      .filter((shop) =>
        matchesShop(shop, query, {
          prefName: store.prefecture(shop.prefCode)?.name ?? '',
          teamNames: shop.teamIds.map((id) => store.team(id)?.name ?? ''),
        }),
      )
      .sort(compareShops)
      .map((shop) => store.shopSummary(shop));
    return c.json({ items, total: items.length });
  });

  app.get('/shops/:id', (c) => {
    const shop = store.shops.get(c.req.param('id'));
    if (!shop) return c.json(NOT_FOUND, 404);
    const kindOrder = (kind: string) => UNIFORM_KINDS.indexOf(kind as (typeof UNIFORM_KINDS)[number]);
    const detail: ShopDetail = {
      ...store.shopSummary(shop),
      hours: shop.hours,
      phone: shop.phone,
      teams: shop.teamIds.flatMap((id) => {
        const team = store.team(id);
        return team ? [store.teamView(team)] : [];
      }),
      uniforms: shop.uniformIds
        .flatMap((id) => store.uniformView(id) ?? [])
        .sort((a, b) => a.teamName.localeCompare(b.teamName, 'ja') || kindOrder(a.kind) - kindOrder(b.kind)),
    };
    return c.json(detail);
  });

  app.get('/shops/:id/listings', (c) => {
    const shop = store.shops.get(c.req.param('id'));
    if (!shop) return c.json(NOT_FOUND, 404);
    const listings = [...store.listings.values()].filter((l) => l.shopId === shop.id && l.status === 'active');
    const now = deps.clock.now();
    return c.json(sortListings(listings, 'new').map((l) => store.listingView(l, now)));
  });

  return app;
}
