import { expect, test } from '@playwright/test';

test('practice hands teach legal moves, passing and bombs before Solo', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const status = page.getByRole('main').getByRole('status');
  await button('How to play').click();
  await page.getByRole('link', { name: 'Try 6 practice hands' }).click();
  await expect(page).toHaveURL('/practice');
  const sound = page.getByRole('switch', { name: 'Game sounds' });
  await sound.click();
  await expect(sound).not.toBeChecked();

  await expect(button('Pass')).toBeDisabled();
  await button('Q of clubs').click();
  await expect(button('Play 1')).toBeDisabled();
  await expect(status).toContainText('3♠');
  await button('Clear').click();
  await button('3 of spades').click();
  await button('Play 1').click();
  await expect(button('Next hand ›')).toBeFocused();
  await button('Try again').click();
  await button('3 of hearts').click();
  await button('3 of spades').click();
  await button('Play 2').click();
  await expect(page.getByRole('group', { name: 'Cards on the table' }).locator('[data-play-card]')).toHaveCount(2);
  await button('Next hand ›').click();

  await button('8 of spades').click();
  await expect(button('Play 1')).toBeDisabled();
  await button('Pass').click();
  await expect(status).toContainText('try to beat', { ignoreCase: true });
  await button('Clear').click();
  await button('8 of hearts').click();
  await button('Play 1').click();
  await button('Next hand ›').click();

  await button('Hint').click();
  await expect(button('8 of clubs')).toHaveAttribute('aria-pressed', 'true');
  await button('Play 2').click();
  await button('Next hand ›').click();
  for (const name of ['K of spades', 'A of hearts', '2 of clubs']) await button(name).click();
  await expect(button('Play 3')).toBeDisabled();
  await button('2 of clubs').click();
  await button('Q of diamonds').click();
  await button('Play 3').click();
  await button('Next hand ›').click();

  await button('Hint').click();
  await expect(status).toContainText('Tap Pass');
  await button('Pass').click();
  await button('Next hand ›').click();
  const cards = page.getByRole('group', { name: 'Hand cards' }).getByRole('button');
  await expect(cards).toHaveCount(6);
  await expect.poll(() => cards.evaluateAll(items => {
    const bounds = items.map(card => card.getBoundingClientRect());
    return bounds.length === 6 && bounds.every(({ width, height, top }) =>
      width >= 44 && height >= 44 && top === bounds[0].top);
  })).toBe(true);
  await cards.first().dragTo(cards.last());
  await button('Play 6').click();
  await expect(status).toContainText('All six hands complete');
  await expect(page.getByRole('navigation').locator('[data-lit=true]')).toHaveCount(6);
  expect(await page.evaluate(() => localStorage.getItem('tien-len:collection:v1'))).toBeNull();
  await page.getByRole('link', { name: 'Play Solo' }).click();
  await expect(page).toHaveURL('/game/solo');
  await expect(sound).not.toBeChecked();
  expect(errors).toEqual([]);
});

test('practice fits a compact phone and follows unfinished hands after a jump', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/practice');
  await expect(page.getByRole('link', { name: 'Solo', exact: true })).toHaveAttribute('href', '/game/solo');
  const nav = page.getByRole('navigation');
  await nav.getByRole('button', { name: /Bombs/ }).click();
  await page.getByRole('button', { name: 'Hint' }).click();
  const play = page.getByRole('button', { name: 'Play 6' });
  await expect(play).toBeInViewport({ ratio: .99 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await play.click();
  await page.getByRole('button', { name: 'Next hand' }).click();
  await expect(page.getByRole('heading', { level: 2 })).toContainText('The first play');
  await expect(nav.locator('[data-lit=true]')).toHaveCount(1);
  await page.getByRole('link', { name: 'Back to home' }).click();
  await expect(page).toHaveURL('/');
});
