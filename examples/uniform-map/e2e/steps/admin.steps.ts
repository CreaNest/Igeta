import { expect, type Page } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { ADMIN_PASSCODE } from '../../playwright.config';
import { Given, Then, When } from './fixtures';
import { control, field, fillField } from './ui.steps';

// FN_4 運営管理

const WRONG_PASSCODE = 'wrong-passcode';

/** 表の行。行の名前はレビュー管理ならニックネーム、通販リンク管理なら販売サイト名 */
const row = (page: Page, name: string) => page.getByRole('row', { name, exact: true });

/** 見出しの列名から、その行のセルを取る */
async function cell(page: Page, name: string, column: string) {
  const headers = await page.getByRole('columnheader').allTextContents();
  const index = headers.indexOf(column);
  if (index < 0) throw new Error(`列がありません: ${column}`);
  return row(page, name).getByRole('cell').nth(index);
}

function today(): string {
  return new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10).replaceAll('-', '/');
}

async function failLogins(page: Page, times: number): Promise<void> {
  for (let i = 0; i < times; i += 1) {
    await page.request.post('/api/admin/login', { data: { passcode: WRONG_PASSCODE } });
  }
}

When('管理ログインを開く', async ({ page }) => {
  await page.goto('/admin/login');
});

When('正しいパスコードを入れて「ログイン」を押す', async ({ page }) => {
  await field(page, 'パスコード').fill(ADMIN_PASSCODE);
  await control(page, 'ログイン').click();
});

When('誤ったパスコードを入れて「ログイン」を押す', async ({ page }) => {
  await field(page, 'パスコード').fill(WRONG_PASSCODE);
  await control(page, 'ログイン').click();
});

Given('誤ったパスコードで{int}回続けて失敗している', async ({ page }, times: number) => {
  await failLogins(page, times);
});

Given('運営管理にログインしている', async ({ page }) => {
  // page.request は画面と Cookie を共有するので、API でログインすれば画面もログイン済みになる
  const res = await page.request.post('/api/admin/login', { data: { passcode: ADMIN_PASSCODE } });
  expect(res.ok()).toBe(true);
});

When('表の{q}の行の{q}を押す', async ({ page }, name: string, button: string) => {
  await row(page, name).getByRole('button', { name: button, exact: true }).click();
});

When('表の{q}の行の{q}を押し、確認ダイアログで{q}を押す', async ({ page }, name: string, button: string, answer: string) => {
  page.once('dialog', (dialog) => {
    expect(dialog.message()).toBe('この通販リンクを販売終了にしますか？');
    void (answer === 'OK' ? dialog.accept() : dialog.dismiss());
  });
  await row(page, name).getByRole('button', { name: button, exact: true }).click();
});

When('通販リンクの登録フォームに正しい内容を入れる', async ({ page }) => {
  await fillField(page, 'ユニフォーム', '東京ベイユナイテッド 2026 ホーム');
  await fillField(page, '販売サイト名', 'ユニフォームストアA');
  await fillField(page, 'URL', 'https://store-a.example.com/items/valid-1');
  await fillField(page, '価格（税込）', '12980');
});

When('店舗登録フォームに正しい内容を入れる', async ({ page }) => {
  await fillField(page, '店舗名', '札幌ユニフォームラボ');
  await fillField(page, '都道府県', '北海道');
  await fillField(page, '住所', '札幌市中央区北1条西9-9-9');
  await fillField(page, '緯度', '43.06');
  await fillField(page, '経度', '141.35');
});

Then('表の{q}の行の{q}は{q}である', async ({ page }, name: string, column: string, value: string) => {
  await expect(row(page, name)).toBeVisible();
  await expect(await cell(page, name, column)).toHaveText(value);
});

Then('表の{q}の行の{q}は今日である', async ({ page }, name: string, column: string) => {
  await expect(row(page, name)).toBeVisible();
  await expect(await cell(page, name, column)).toHaveText(today());
});

Then('表の行は次の順に並ぶ:', async ({ page }, table: DataTable) => {
  const names = table.raw().flat();
  await expect(page.locator('tbody tr')).toHaveCount(names.length);
  for (const [index, name] of names.entries()) {
    await expect(page.locator('tbody tr').nth(index)).toHaveAttribute('aria-label', name);
  }
});

Then('表の{q}の行に操作のボタンが無い', async ({ page }, name: string) => {
  await expect(row(page, name)).toBeVisible();
  await expect(row(page, name).getByRole('button')).toHaveCount(0);
});
