import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { createApi, createDeps } from './app.js';
import { loadSample } from './seed/sample.js';

const e2e = process.env.E2E === '1';
const port = Number(process.env.PORT ?? 8787);
const passcode = process.env.ADMIN_PASSCODE ?? 'uniform-admin';

const deps = createDeps({ passcode, e2e });
loadSample(deps.store, deps.clock.now());

const app = new Hono();
app.route('/api', createApi(deps, { e2e }));
// build した画面 (dist/)。どのパスでも index.html を返し、画面側のルーターに任せる
app.use('/*', serveStatic({ root: './dist' }));
app.get('*', serveStatic({ path: './dist/index.html' }));

serve({ fetch: app.fetch, port }, () => {
  console.log(`ユニフォームマップ: http://localhost:${port}${e2e ? ' (E2E)' : ''}`);
});
