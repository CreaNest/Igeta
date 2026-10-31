import { expect, type Page } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { expandValue, Given, Then, When } from './fixtures';

// 画面の汎用の操作と確認。文言は PRD の UI 要素の文言そのまま

/** ラベルの付いた入力欄 (input・select・textarea) */
export function field(page: Page, label: string) {
  return page.getByLabel(label, { exact: true });
}

/** ボタンかリンク (どちらの役割でも同じ書き方で押せるように) */
export function control(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true }).or(page.getByRole('link', { name, exact: true })).first();
}

When('URL{q}を開く', async ({ page }, path: string) => {
  await page.goto(path);
});

When('今の URL を開き直す', async ({ page }) => {
  await page.goto(page.url());
});

When('{q}を押す', async ({ page }, name: string) => {
  await control(page, name).click();
});

When('{q}に{q}と入れる', async ({ page }, label: string, value: string) => {
  await field(page, label).fill(value);
});

When('{q}に{int}文字を入れる', async ({ page }, label: string, count: number) => {
  await field(page, label).fill('あ'.repeat(count));
});

When('{q}で{q}を選ぶ', async ({ page }, label: string, option: string) => {
  await field(page, label).selectOption({ label: option });
});

When('{q}をチェックする', async ({ page }, label: string) => {
  await page.getByLabel(label, { exact: true }).check();
});

Given('{q}の取得が失敗する', async ({ page }, what: string) => {
  const paths: Record<string, RegExp> = {
    店舗情報: /\/api\/shops(\?|$)/,
    ユニフォーム情報: /\/api\/listings(\?|$)/,
  };
  const pattern = paths[what];
  if (!pattern) throw new Error(`取得の種類が分かりません: ${what}`);
  await page.route(pattern, (route) => route.abort());
});

Given('{q}が失敗する', async ({ page }, what: string) => {
  const routes: Record<string, RegExp> = {
    レビューの保存: /\/api\/shops\/[^/]+\/reviews$/,
    通報の送信: /\/api\/reviews\/[^/]+\/reports$/,
  };
  const pattern = routes[what];
  if (!pattern) throw new Error(`処理の種類が分かりません: ${what}`);
  await page.route(pattern, (route) => (route.request().method() === 'POST' ? route.abort() : route.fallback()));
});

Then('{q}と表示される', async ({ page }, text: string) => {
  await expect(page.getByText(text, { exact: true }).first()).toBeVisible();
});

Then('{q}は表示されない', async ({ page }, text: string) => {
  await expect(page.getByText(text, { exact: true })).toHaveCount(0);
});

Then('次の文言が表示される:', async ({ page }, table: DataTable) => {
  for (const text of table.raw().flat()) {
    await expect(page.getByText(text, { exact: true }).first()).toBeVisible();
  }
});

Then('見出し{q}が表示される', async ({ page }, text: string) => {
  await expect(page.getByRole('heading', { level: 1, name: text, exact: true })).toBeVisible();
});

Then('{q}ボタンが表示される', async ({ page }, name: string) => {
  await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
});

Then('{q}ボタンは表示されない', async ({ page }, name: string) => {
  await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);
});

Then('{q}リンクが表示される', async ({ page }, name: string) => {
  await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
});

Then('{q}の選択は{q}である', async ({ page }, label: string, option: string) => {
  await expect(field(page, label).locator('option:checked')).toHaveText(option);
});

Then('{q}の値は{q}である', async ({ page }, label: string, value: string) => {
  await expect(field(page, label)).toHaveValue(expandValue(value));
});

When('フォームに次の内容を入れる:', async ({ page }, table: DataTable) => {
  for (const [label, raw] of table.raw()) {
    await fillField(page, label!, expandValue(raw ?? ''));
  }
});

/** 項目の種類に合わせて入れる。「評価」はラジオ、「取扱チーム」はチェック、select はラベルで選ぶ */
export async function fillField(page: Page, label: string, value: string): Promise<void> {
  if (label === '評価') {
    if (value) await page.getByLabel(value, { exact: true }).check();
    return;
  }
  if (label === '取扱チーム') {
    for (const team of value.split('、').filter(Boolean)) await page.getByLabel(team, { exact: true }).check();
    return;
  }
  const input = field(page, label);
  if ((await input.evaluate((el) => el.tagName)) === 'SELECT') {
    await input.selectOption(value ? { label: value } : { index: 0 });
  } else {
    await input.fill(value);
  }
}
