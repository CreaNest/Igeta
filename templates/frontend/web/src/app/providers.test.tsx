// Provider のテスト: 子から useApi で Api が取れる。公開 API なので要求に認証の頭は付かない。

import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Providers } from '@/app/providers';
import { useApi } from '@/shared/application/hooks/api';
import type { Api } from '@/shared/domain/api';

describe('Providers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('子から useApi で取れ、その要求は認証の頭を付けない', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);
    const seen: { api?: Api } = {};
    function Probe() {
      seen.api = useApi();
      return null;
    }

    render(
      <Providers>
        <Probe />
      </Providers>,
    );
    await seen.api?.get('/api/ping');

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0]?.[1]?.headers).toBeUndefined();
  });
});
