import { test, expect } from '@playwright/test';

test('public search cancels, auto-deals, restores a private hand and lets either seat queue again', async ({ page, browser }) => {
  // The public pool is shared across browser projects.
  test.skip(test.info().project.name !== 'pixel');
  const guest = await browser.newPage();
  try {
    await page.goto('/lobby');
    await page.getByRole('button', { name: 'Quick Match' }).click();
    await page.getByLabel('Public nickname').fill('Mai');
    await page.getByRole('button', { name: 'Claim 100 gold' }).click();
    await expect(page.getByText('400 gold', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: /Claimed today/ })).toBeDisabled();
    await page.getByLabel('Public nickname').fill('Mai');
    await page.getByRole('radio', { name: '25 gold' }).check();
    await expect(page.getByText(/Winner Takes All/)).toBeVisible();
    const find = page.getByRole('button', { name: 'Find players' });
    await find.click();
    await expect(page.getByRole('status')).toContainText('1 of 4');
    await page.getByRole('button', { name: 'Cancel search' }).click();
    await expect(find).toBeEnabled();
    await page.getByRole('radio', { name: 'Ranked' }).check();
    await expect(page.getByText('400 gold', { exact: true })).toBeVisible();
    await guest.goto(page.url());
    await guest.getByLabel('Public nickname').fill('Tuan');
    await guest.getByRole('button', { name: 'Find players' }).click();
    await find.click();
    const hand = page.locator('[data-hand-card]');
    await expect(hand).toHaveCount(13);
    const ids = () => hand.evaluateAll(cards => cards.map(card => card.getAttribute('data-hand-card')));
    const before = await ids();
    await page.reload();
    await expect(hand).toHaveCount(13);
    expect(await ids()).toEqual(before);
    await guest.getByRole('button', { name: 'Leave room?' }).click();
    await guest.getByRole('button', { name: 'Leave Room', exact: true }).click();
    await page.getByRole('button', { name: 'Find another table' }).click();
    await expect(page.getByRole('status')).toContainText('1 of 4');
  } finally {
    await guest.close();
  }
});
