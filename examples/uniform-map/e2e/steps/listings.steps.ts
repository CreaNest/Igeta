import { expect, type Page } from '@playwright/test';
import type { DataTable } from 'playwright-bdd';
import { Then, When } from './fixtures';

// FN_3 ネット販売一覧

const cards = (page: Page) => page.locator('article.card');
const card = (page: Page, label: string) => page.getByRole('article', { name: label, exact: true });

/** 日本時間の今日 (YYYY/MM/DD)。表の「{今日}」を置き換える */
function today(): string {
  return new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10).replaceAll('-', '/');
}

When('ネット販売一覧を開く', async ({ page }) => {
  await page.goto('/online');
});

Then('カードが{int}枚表示される', async ({ page }, count: number) => {
  await expect(cards(page)).toHaveCount(count);
});

Then('全カードの見出しが{q}で始まる', async ({ page }, prefix: string) => {
  await expect(cards(page).first()).toBeVisible();
  for (const heading of await cards(page).getByRole('heading').allTextContents()) {
    expect(heading.startsWith(prefix)).toBe(true);
  }
});

Then('カードの見出しは次の順に並ぶ:', async ({ page }, table: DataTable) => {
  await expect(cards(page).getByRole('heading')).toHaveText(table.raw().flat());
});

Then('カードの価格は次の順に並ぶ:', async ({ page }, table: DataTable) => {
  await expect(cards(page).locator('.price')).toHaveText(table.raw().flat());
});

Then('{q}のカードに次の内容が表示される:', async ({ page }, label: string, table: DataTable) => {
  for (const text of table.raw().flat()) {
    await expect(card(page, label).getByText(text.replace('{今日}', today()), { exact: true })).toBeVisible();
  }
});

Then('{q}のカードに{q}が表示される', async ({ page }, label: string, text: string) => {
  await expect(card(page, label).getByText(text, { exact: true })).toBeVisible();
});

Then('{q}のカードに{q}は表示されない', async ({ page }, label: string, text: string) => {
  await expect(card(page, label)).toBeVisible();
  await expect(card(page, label).getByText(text, { exact: true })).toHaveCount(0);
});

Then('「販売ページを開く」は{q}を新しいタブで開く', async ({ page }, url: string) => {
  const link = page.getByRole('link', { name: '販売ページを開く', exact: true });
  await expect(link).toHaveAttribute('href', url);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', /noopener/);
  await expect(link).toHaveAttribute('rel', /noreferrer/);
});

Then('店舗詳細の「ネットで買えるユニフォーム」は次のとおりである:', async ({ page }, table: DataTable) => {
  const items = page.getByRole('list', { name: 'ネットで買えるユニフォーム' }).getByRole('listitem');
  await expect(items).toHaveCount(table.raw().length);
  for (const [index, [label]] of table.raw().entries()) {
    await expect(items.nth(index)).toContainText(label!);
  }
});
