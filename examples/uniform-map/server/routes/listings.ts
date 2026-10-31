import { Hono } from 'hono';
import type { Deps } from '../deps.js';
import { LISTING_PAGE_SIZE, matchesListing, parseListingFilter, sortListings } from '../domain/listings.js';

/** FN_3 ネット販売一覧 */
export function listingRoutes(deps: Deps): Hono {
  const app = new Hono();
  const { store } = deps;

  app.get('/listings', (c) => {
    const result = parseListingFilter(c.req.query());
    if (!result.ok) return c.json({ errors: result.errors }, 400);
    const now = deps.clock.now();
    const offset = Math.max(0, Number(c.req.query('offset')) || 0);
    const views = [...store.listings.values()].map((l) => store.listingView(l, now)).filter((l) => matchesListing(l, result.value));
    const sorted = sortListings(views, result.value.sort);
    return c.json({ items: sorted.slice(offset, offset + LISTING_PAGE_SIZE), total: sorted.length });
  });

  return app;
}
