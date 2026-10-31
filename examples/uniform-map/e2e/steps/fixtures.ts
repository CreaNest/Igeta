import { expect } from '@playwright/test';
import { createBdd, defineParameterType, test as base } from 'playwright-bdd';

/** 「…」で囲んだ文言。Gherkin を日本語の書き方のまま書けるようにする */
defineParameterType({ name: 'q', regexp: /「([^」]*)」/, transformer: (s: string) => s });

export const test = base.extend<{ resetData: void }>({
  // 各シナリオの前に、サーバーのデータ・時計・ログイン状態を空に戻す。地図タイルは外へ取りに行かない
  resetData: [
    async ({ page, request }, use) => {
      await page.route('**/tile.openstreetmap.org/**', (route) => route.abort());
      const res = await request.post('/api/__test__/reset', { data: { sample: false } });
      expect(res.ok()).toBe(true);
      await use();
    },
    { auto: true },
  ],
});

export const { Given, When, Then } = createBdd(test);

/** 「23時間59分前」「3日前」「ちょうど24時間前」を分にする */
export function minutesAgo(text: string): number {
  const m = /^(?:ちょうど)?(?:(\d+)日)?(?:(\d+)時間)?(?:(\d+)分)?前$/.exec(text.trim());
  if (!m) throw new Error(`時刻の書き方が読めません: ${text}`);
  return Number(m[1] ?? 0) * 1440 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

/** 「<20文字>」を 20 文字の文字列にする。それ以外はそのまま */
export function expandValue(value: string): string {
  const m = /^<(\d+)文字>$/.exec(value);
  return m ? 'あ'.repeat(Number(m[1])) : value;
}

/** 「、」区切りの列 */
export function list(value: string | undefined): string[] {
  return (value ?? '').split('、').map((s) => s.trim()).filter(Boolean);
}

export async function shopIdByName(request: import('@playwright/test').APIRequestContext, name: string): Promise<string> {
  const body = (await (await request.get('/api/shops')).json()) as { items: Array<{ id: string; name: string }> };
  const shop = body.items.find((s) => s.name === name);
  if (!shop) throw new Error(`店舗が登録されていません: ${name}`);
  return shop.id;
}
