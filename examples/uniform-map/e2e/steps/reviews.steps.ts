import { expect, type Page } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { shopIdByName, Then, When } from './fixtures';
import { control, field } from './ui.steps';

// FN_2 レビュー

const reviews = (page: Page) => page.getByRole('region', { name: 'レビュー' }).getByRole('article');
const review = (page: Page, nickname: string) => page.getByRole('article', { name: `${nickname}のレビュー`, exact: true });

When('{q}のレビュー投稿を開く', async ({ page, request }, shop: string) => {
  await page.goto(`/shops/${await shopIdByName(request, shop)}/reviews/new`);
});

When('存在しない店舗 ID のレビュー投稿を開く', async ({ page }) => {
  await page.goto('/shops/s99999/reviews/new');
});

When('{q}で{q}へレビューを投稿する', async ({ page, request }, nickname: string, shop: string) => {
  await page.goto(`/shops/${await shopIdByName(request, shop)}/reviews/new`);
  await field(page, 'ニックネーム').fill(nickname);
  await page.getByLabel('4点', { exact: true }).check();
  await field(page, '本文').fill('試合の前に寄りました。品揃えが良かったです。');
  await control(page, '投稿する').click();
});

When('店舗詳細を再読み込みする', async ({ page }) => {
  await page.reload();
});

When('{q}のレビューの「通報する」を押し、確認ダイアログで{q}を押す', async ({ page }, nickname: string, answer: string) => {
  page.once('dialog', (dialog) => {
    expect(dialog.message()).toBe('このレビューを通報しますか？');
    void (answer === 'OK' ? dialog.accept() : dialog.dismiss());
  });
  await review(page, nickname).getByRole('button', { name: '通報する', exact: true }).click();
});

Then('レビューは次の順に並ぶ:', async ({ page }, table: DataTable) => {
  await expect(reviews(page).locator('header strong')).toHaveText(table.raw().flat());
});

Then('レビューが{int}件表示される', async ({ page }, count: number) => {
  await expect(reviews(page)).toHaveCount(count);
});

Then('{q}のレビューが表示される', async ({ page }, nickname: string) => {
  await expect(review(page, nickname)).toBeVisible();
});

Then('{q}のレビューは表示されない', async ({ page }, nickname: string) => {
  await expect(review(page, nickname)).toHaveCount(0);
});

Then('{q}のレビューのボタンは押せない{q}である', async ({ page }, nickname: string, label: string) => {
  await expect(review(page, nickname).getByRole('button', { name: label, exact: true })).toBeDisabled();
});

Then('{q}のレビューのボタンは{q}である', async ({ page }, nickname: string, label: string) => {
  await expect(review(page, nickname).getByRole('button', { name: label, exact: true })).toBeEnabled();
});
