import { expect } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { shopIdByName, Then, When } from './fixtures';

// FN_1 店舗マップ・店舗詳細

const pins = (page: import('@playwright/test').Page) => page.getByRole('region', { name: '店舗の地図' }).locator('.leaflet-marker-icon');

When('店舗マップを開く', async ({ page }) => {
  await page.goto('/');
});

When('{q}の店舗詳細を開く', async ({ page, request }, name: string) => {
  await page.goto(`/shops/${await shopIdByName(request, name)}`);
});

When('存在しない店舗 ID の店舗詳細を開く', async ({ page }) => {
  await page.goto('/shops/s99999');
});

When('{q}のピンを押す', async ({ page }, name: string) => {
  await pins(page).and(page.locator(`[title="${name}"]`)).click();
});

When('ポップアップの{q}を押す', async ({ page }, name: string) => {
  await page.locator('.leaflet-popup').getByRole('link', { name, exact: true }).click();
});

Then('地図にピンが{int}個表示される', async ({ page }, count: number) => {
  // 読み込みが終わってから数える (0 個の確認が読み込み中に通らないように)
  await expect(page.getByText('読み込み中…')).toHaveCount(0);
  await expect(pins(page)).toHaveCount(count);
});

Then('店舗リストは次の順に並ぶ:', async ({ page }, table: DataTable) => {
  await expect(page.getByRole('list', { name: '店舗リスト' }).getByRole('link')).toHaveText(table.raw().flat());
});

Then('ポップアップに次の内容が表示される:', async ({ page }, table: DataTable) => {
  const popup = page.locator('.leaflet-popup');
  for (const text of table.raw().flat()) {
    await expect(popup.getByText(text, { exact: true })).toBeVisible();
  }
});

Then('URL に検索条件が無い', async ({ page }) => {
  await expect(page).toHaveURL(/\/$/);
});

Then('基本情報は次のとおりである:', async ({ page }, table: DataTable) => {
  for (const [label, value] of table.raw()) {
    const row = page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) });
    await expect(row.getByRole('cell')).toHaveText(value!);
  }
});

Then('取扱ユニフォームは次の順に並ぶ:', async ({ page }, table: DataTable) => {
  await expect(page.getByRole('list', { name: '取扱ユニフォーム' }).getByRole('listitem')).toHaveText(table.raw().flat());
});
