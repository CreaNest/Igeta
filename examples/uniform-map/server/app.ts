import { Hono } from 'hono';
import { Clock } from './clock.js';
import type { Deps } from './deps.js';
import { LoginGuard } from './domain/admin-auth.js';
import { adminRoutes } from './routes/admin.js';
import { listingRoutes } from './routes/listings.js';
import { reviewRoutes } from './routes/reviews.js';
import { shopRoutes } from './routes/shops.js';
import { testingRoutes } from './routes/testing.js';
import { Store } from './store.js';

export type AppOptions = { passcode: string; e2e: boolean; store?: Store; clock?: Clock };

export function createDeps(options: AppOptions): Deps {
  return {
    store: options.store ?? new Store(),
    clock: options.clock ?? new Clock(),
    guard: new LoginGuard(options.passcode),
    sessions: new Set(),
    passcode: options.passcode,
  };
}

/** API を組み立てる。/api/__test__ は E2E のときだけ */
export function createApi(deps: Deps, options: Pick<AppOptions, 'e2e'>): Hono {
  const api = new Hono();
  api.route('/', shopRoutes(deps));
  api.route('/', reviewRoutes(deps));
  api.route('/', listingRoutes(deps));
  api.route('/', adminRoutes(deps));
  if (options.e2e) api.route('/', testingRoutes(deps));
  api.all('*', (c) => c.json({ errors: { form: 'Not Found' } }, 404));
  return api;
}
