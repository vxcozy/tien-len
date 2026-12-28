import { test, expect } from '@playwright/test';
import { playPublicHand } from './play-public-hand.mjs';

test('four people see turns to their right and one first-out payout', async ({ page, browser }) => {
  // The live queue is shared across projects. Use the high entry in this one.
  test.skip(test.info().project.name !== 'desktop');
  const names = ['Mai', 'Tuan', 'Linh', 'Hoa'];
  const pages = [page, ...await Promise.all(names.slice(1).map(() => browser.newPage()))];
  try {
    await Promise.all(pages.map(async (player, i) => {
      await player.emulateMedia({ reducedMotion: 'reduce' });
      await player.goto('/quick');
      await player.getByLabel('Public nickname').fill(names[i]);
      await player.getByRole('radio', { name: '100 gold' }).check();
      await expect(player.getByRole('button', { name: 'Find players' })).toBeEnabled();
    }));
    for (const [i, player] of pages.entries()) {
      await player.getByRole('button', { name: 'Find players' }).click();
      if (i < 3) await expect(player.getByRole('status')).toContainText((i + 1) + ' of 4');
    }
    for (const [i, player] of pages.entries()) {
      await expect(player.locator('[data-hand-card]')).toHaveCount(13);
      const next = player.locator('[data-seat]').filter({ hasText: names[(i + 1) % 4] });
      await expect(next).toHaveCount(1);
      expect(await next.evaluate(seat => seat.getBoundingClientRect().left > window.innerWidth / 2)).toBe(true);
    }

    const leader = await playPublicHand(pages);
    for (const player of pages) {
      const balance = player === leader ? '+300 gold · 600 total' : '-100 gold · 200 total';
      await expect(player.getByText('400 gold pot · ' + balance)).toBeVisible();
      await expect(player.getByRole('list', { name: 'Final standings' }).getByRole('listitem')).toHaveCount(1);
    }
    await leader.reload();
    await expect(leader.getByText(/600 total/)).toBeVisible();
  } finally {
    await Promise.all(pages.slice(1).map(p => p.close()));
  }
});
