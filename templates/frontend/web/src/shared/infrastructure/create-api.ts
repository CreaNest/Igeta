// 公開 API の呼び出し (認証を付けない)。失敗しても投げず、結果の形で返す。

import type { Api, ApiError, ApiResult, Query } from '@/shared/domain/api';

function withQuery(path: string, query: Query | undefined): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text === '' ? path : `${path}?${text}`;
}

function errorOf(data: unknown): ApiError | null {
  if (data === null || typeof data !== 'object' || !('error' in data)) return null;
  const error = (data as { error: unknown }).error;
  return error !== null && typeof error === 'object' ? (error as ApiError) : null;
}

export function createApi(fetchImpl: typeof fetch = fetch): Api {
  async function request<T>(method: string, path: string, body?: unknown): Promise<ApiResult<T>> {
    try {
      const init: RequestInit = { method };
      if (body !== undefined) {
        init.headers = { 'content-type': 'application/json' };
        init.body = JSON.stringify(body);
      }
      const response = await fetchImpl(path, init);
      let data: unknown = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }
      return response.ok
        ? { ok: true, status: response.status, body: data as T }
        : { ok: false, status: response.status, error: errorOf(data) };
    } catch {
      return { ok: false, status: 0, error: null };
    }
  }

  return {
    get: (path, query) => request('GET', withQuery(path, query)),
    post: (path, body) => request('POST', path, body),
  };
}
