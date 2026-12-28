import { expect, type Page } from '@playwright/test';

// Drive the real turn controls in seat order. The opener keeps the lead as
// everyone passes. Both two-player ranked and first-out games end here.
export async function playPublicHand(pages: Page[]) {
  const turn = (p: Page) => p.getByText('Your Turn!', { exact: true });
  await expect.poll(async () => (await Promise.all(pages.map(p => turn(p).isVisible()))).filter(Boolean).length).toBe(1);
  const first = (await Promise.all(pages.map(p => turn(p).isVisible()))).indexOf(true);
  const leader = pages[first];
  const cards = leader.getByRole('group', { name: 'Hand cards' }).getByRole('button');
  for (let remaining = 13; remaining > 0; remaining--) {
    await expect(turn(leader)).toBeVisible();
    await expect(cards).toHaveCount(remaining);
    await expect(cards.first()).toBeEnabled();
    await cards.first().press('Enter');
    await leader.getByRole('button', { name: 'Play 1', exact: true }).click();
    if (remaining === 1) break;
    for (let offset = 1; offset < pages.length; offset++) {
      const next = pages[(first + offset) % pages.length];
      await expect(turn(next)).toBeVisible();
      await next.getByRole('button', { name: 'Pass', exact: true }).click();
    }
  }
  return leader;
}
