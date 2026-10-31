import { expect, type APIRequestContext } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { Given, list, minutesAgo, Then } from './fixtures';

// データの前提。テスト専用 API (/api/__test__) で、名前を使って入れる

async function post(request: APIRequestContext, path: string, data: unknown): Promise<void> {
  const res = await request.post(`/api/__test__/${path}`, { data });
  expect(res.ok(), await res.text()).toBe(true);
}

Given('次の店舗が登録されている:', async ({ request }, table: DataTable) => {
  for (const row of table.hashes()) {
    await post(request, 'shops', {
      name: row['店舗名'],
      pref: row['都道府県'],
      address: row['住所'] || undefined,
      hours: row['営業時間'] || undefined,
      phone: row['電話番号'] || undefined,
      teams: list(row['取扱チーム']),
      uniforms: list(row['取扱ユニフォーム']),
    });
  }
});

Given('店舗が1件も登録されていない', async () => {
  // 各シナリオの前にデータは空になっている
});

Given('{q}に次のレビューがある:', async ({ request }, shop: string, table: DataTable) => {
  for (const [index, row] of table.hashes().entries()) {
    await post(request, 'reviews', {
      shop,
      nickname: row['ニックネーム'],
      rating: Number(row['評価'] ?? 3),
      // 投稿時刻の指定が無ければ、表の上の行ほど新しくならないよう 1 分ずつずらす
      minutesAgo: row['投稿'] ? minutesAgo(row['投稿']) : 60 + (table.hashes().length - index),
      reportCount: Number(row['通報数'] ?? 0),
      status: { 非表示: 'hidden_report', '非表示（通報）': 'hidden_report', '非表示（運営）': 'hidden_admin' }[row['状態'] ?? ''] ?? 'public',
    });
  }
});

Given('{q}にレビューが{int}件ある', async ({ request }, shop: string, count: number) => {
  for (let i = 0; i < count; i += 1) {
    await post(request, 'reviews', { shop, nickname: `投稿者${i + 1}`, rating: 3, minutesAgo: 60 + i });
  }
});

Given('次の通販リンクが登録されている:', async ({ request }, table: DataTable) => {
  for (const [index, row] of table.hashes().entries()) {
    await post(request, 'listings', {
      uniform: row['ユニフォーム'] || undefined,
      siteName: row['販売サイト'] || undefined,
      url: row['URL'] || undefined,
      price: row['価格'] ? Number(row['価格']) : undefined,
      shop: row['取扱店舗'] || undefined,
      checkedDaysAgo: row['最終確認'] ? daysAgo(row['最終確認']) : 0,
      status: row['状態'] === '販売終了' ? 'ended' : 'active',
      createdMinutesAgo: row['登録'] ? minutesAgo(row['登録']) : 60 + (table.hashes().length - index),
    });
  }
});

Given('販売中の通販リンクが{int}件登録されている', async ({ request }, count: number) => {
  for (let i = 0; i < count; i += 1) {
    await post(request, 'listings', { price: 10000 + i, createdMinutesAgo: 60 + i });
  }
});

Given('時計を{int}分進める', async ({ request }, minutes: number) => {
  await post(request, 'clock', { advanceMinutes: minutes });
});

Then('保存されたレビューは{int}件である', async ({ request }, count: number) => {
  const stats = (await (await request.get('/api/__test__/stats')).json()) as { reviews: number };
  expect(stats.reviews).toBe(count);
});

function daysAgo(text: string): number {
  if (text === '今日') return 0;
  const m = /^(\d+)日前$/.exec(text);
  if (!m) throw new Error(`最終確認の書き方が読めません: ${text}`);
  return Number(m[1]);
}
