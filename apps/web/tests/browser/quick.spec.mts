import { test, expect } from '@playwright/test';
import { playPublicHand } from './play-public-hand.mjs';

test('a session outage allows reconnecting without joining a queue or losing the nickname', async ({ page }) => {
  await page.route('**/api/session', route => route.fulfill({
    status: 503, json: { error: 'Multiplayer is not configured' },
  }), { times: 1 });
  await page.goto('/quick');
  const alert = page.getByRole('main').getByRole('alert');
  await expect(alert).toContainText('Multiplayer is unavailable');
  await expect(page.getByText('Connecting…')).toHaveCount(0);
  const nickname = page.getByLabel('Public nickname');
  await nickname.fill('Mai');
  await page.getByRole('radio', { name: '25 gold' }).check();
  await page.getByRole('button', { name: 'Reconnect' }).click();
  await expect(page.getByRole('button', { name: 'Find players' })).toBeEnabled();
  await expect(nickname).toHaveValue('Mai');
  await expect(page.getByRole('radio', { name: '25 gold' })).toBeChecked();
  await expect(alert).toHaveCount(0);
});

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
    await guest.getByRole('button', { name: 'Send a reaction' }).click();
    await guest.getByRole('button', { name: 'Clap', exact: true }).click();
    await expect(page.locator('.sticker-caption')).toContainText('Tuan');
    await guest.getByRole('button', { name: 'Leave room?' }).click();
    await guest.getByRole('button', { name: 'Leave Room', exact: true }).click();
    await page.getByRole('button', { name: 'Find another table' }).click();
    await expect(page.getByRole('status')).toContainText('1 of 4');

    // The second table is a completed ranked game. The first walkover
    // must award neither points nor gold to the player who stayed.
    await guest.goto(page.url());
    await guest.getByRole('button', { name: 'Find players' }).click();
    await expect(hand).toHaveCount(13);
    await expect(guest.locator('[data-hand-card]')).toHaveCount(13);
    const winner = await playPublicHand([page, guest]);
    for (const player of [page, guest]) {
      const bonus = player === winner ? 30 : 10;
      await expect(player.getByText('+' + bonus + ' gold · ' + ((player === page ? 400 : 300) + bonus) + ' total')).toBeVisible();
      await expect(player.getByText(player === winner ? /12 pts \(\+12\)/ : /0 pts \(0\)/)).toBeVisible();
    }
    await winner.getByRole('button', { name: 'Find another table' }).click();
    await winner.getByRole('button', { name: 'Cancel search' }).click();
    await winner.getByRole('button', { name: 'Leaderboard' }).click();
    const top = winner.getByRole('list', { name: 'Top ten' }).getByRole('listitem').first();
    await expect(top).toContainText('(you)');
    await expect(top).toContainText('12 pts');
  } finally {
    await guest.close();
  }
});
