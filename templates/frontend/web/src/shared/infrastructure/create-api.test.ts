// 公開 API の呼び出しのテスト: 認証の頭は付けない・本文の JSON・失敗の error の受け渡し・通信できないときは投げず status 0。

import { describe, expect, it, vi } from 'vitest';
import { createApi } from '@/shared/infrastructure/create-api';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('createApi', () => {
  it('成功は ok と本文。query は空と未定義を除く。認証の頭は付けない', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse(200, { ok: true, items: [] }));
    const api = createApi(fetchImpl);

    const result = await api.get('/api/samples', { page: 2, empty: '', none: undefined });

    expect(result).toEqual({ ok: true, status: 200, body: { ok: true, items: [] } });
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe('/api/samples?page=2');
    expect(init?.headers).toBeUndefined();
  });

  it('本文は JSON にして送る (content-type だけを付ける)', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse(201, {}));
    await createApi(fetchImpl).post('/api/samples', { name: 'x' });
    const init = fetchImpl.mock.calls[0]?.[1];
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe('{"name":"x"}');
    expect(init?.headers).toEqual({ 'content-type': 'application/json' });
  });

  it('失敗の本文の error を返す', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => jsonResponse(409, { ok: false, error: { code: 'NAME_TAKEN', message: 'taken' } }));
    const result = await createApi(fetchImpl).post('/api/samples', {});
    expect(result).toEqual({ ok: false, status: 409, error: { code: 'NAME_TAKEN', message: 'taken' } });
  });

  it('通信できないときは投げずに status 0', async () => {
    const api = createApi(vi.fn<typeof fetch>(async () => Promise.reject(new TypeError('offline'))));
    expect(await api.get('/api/samples')).toEqual({ ok: false, status: 0, error: null });
  });
});
