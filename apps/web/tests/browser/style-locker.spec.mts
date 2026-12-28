import { expect, test } from '@playwright/test';

test('earned stickers and victory art stay equipped across collection visits', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const key = 'tien-len:collection:v1';
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify({ games: 3, wins: 1, xp: 100 }));
    }
  });
  await page.goto('/collection');
  const locker = page.locator('.style-locker');
  const summary = locker.locator('summary');
  await summary.click();
  const reef = locker.getByRole('button', { name: /Coral reef/ });
  const lotus = locker.getByRole('button', { name: /Lotus bloom/ });
  await expect(reef).toHaveAttribute('aria-pressed', 'false');
  await expect(locker.getByRole('button', { name: /Festival|Golden koi/ })).toHaveCount(0);
  await expect(locker).toContainText('Locked · 1/2 wins');
  await reef.click();
  await lotus.click();
  await expect(reef).toHaveAttribute('aria-pressed', 'true');
  await expect(lotus).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(summary).toContainText('Coral reef · Lotus bloom');
  await summary.click();
  await expect(reef).toHaveAttribute('aria-pressed', 'true');
  await expect(lotus).toHaveAttribute('aria-pressed', 'true');
  await locker.getByRole('button', { name: /No extra effect/ }).click();
  await expect(summary).toContainText('Coral reef · No extra effect');
  expect(await locker.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});
