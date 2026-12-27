import { expect, test, type Locator } from '@playwright/test';

async function centered(target: Locator) {
  await expect(target).toBeVisible();
  await expect.poll(() => target.evaluate(element => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const rect = range.getBoundingClientRect();
    // A DOM range includes the trailing tracking space after the final glyph.
    const tracking = parseFloat(getComputedStyle(element).letterSpacing) || 0;
    return Math.abs(rect.left + (rect.width - tracking) / 2 - document.documentElement.clientWidth / 2);
  })).toBeLessThan(2);
}

test('menus center their text and return focus after choosing a level or dismissing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const mode of ['Solo', 'Multiplayer']) {
    await centered(page.getByRole('button', { name: mode, exact: true }).locator('span'));
  }
  const level = page.getByRole('button', { name: 'Solo difficulty' });
  await expect(level).toHaveAccessibleDescription('Classic');
  await level.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await centered(dialog.getByRole('heading'));
  await expect(dialog).toHaveCSS('transform', 'none');
  const active = dialog.getByRole('button', { pressed: true });
  await expect(active).toBeFocused();
  await expect(active).toContainText('Classic');
  await dialog.getByRole('button', { name: /Expert/ }).press('Enter');
  await expect(level).toBeFocused();
  await expect(level).toHaveText('Expert');
  await expect(level).toHaveAccessibleDescription('Expert');
  await level.click();
  await expect(active).toContainText('Expert');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 568 });
  const shortcuts = page.locator('.home-shortcuts > :is(button, a)');
  await expect(shortcuts).toHaveCount(5);
  await expect(shortcuts.first()).toHaveCSS('font-weight', '800');
  expect(await shortcuts.evaluateAll(items => items.every(item => {
    const box = item.getBoundingClientRect();
    const label = item.querySelector('.goal-badge > span, :scope > span:not(.goal-badge)')!;
    const range = document.createRange();
    range.selectNodeContents(label);
    const rect = range.getClientRects()[0];
    return box.height >= 44 && box.width >= 44 && rect.left >= box.left && rect.right <= box.right;
  }))).toBe(true);
  for (const name of ['Daily challenges', 'How to play']) {
    const trigger = page.getByRole('button', { name });
    await expect(trigger).toBeInViewport({ ratio: .99 });
    await trigger.click();
    const heading = dialog.getByRole('heading', { name, exact: true });
    await centered(heading);
    await expect(heading).toHaveCSS('font-weight', '800');
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toHaveCount(0);
  }
  await page.getByRole('link', { name: 'Practice', exact: true }).click();
  await centered(page.getByRole('heading', { level: 1 }));
  await expect(page.getByRole('button', { name: 'Hint' })).toBeInViewport({ ratio: .99 });
});

test('room code validation waits for blur, name submits by Enter and copying keeps the code centered', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async () => {} },
  }));
  await page.goto('/lobby');
  await centered(page.getByRole('heading', { name: 'Multiplayer' }));
  const code = page.getByLabel('Room code');
  await code.fill('AB');
  await expect(code).toHaveAttribute('aria-invalid', 'false');
  await code.blur();
  await expect(code).toHaveAccessibleDescription(/six characters/);
  await code.fill('abc234');
  await expect(code).toHaveValue('ABC234');
  await expect(code).toHaveAttribute('aria-invalid', 'false');
  const name = page.getByLabel('Your name');
  await name.fill('Mai');
  await name.press('Enter');
  await expect(page).toHaveURL(/\/lobby\/[A-Z2-9]{6}$/);
  const display = page.getByText(page.url().split('/').pop()!, { exact: true });
  await centered(display);
  await page.getByRole('button', { name: 'Copy' }).click();
  await expect(page.getByRole('status')).toHaveText('Code copied');
  await centered(display);
  await page.getByRole('button', { name: 'Leave Room' }).click();
  await expect(page).toHaveURL('/lobby');
});

test('collection keeps the portrait preview next to its options on wide screens', async ({ page }) => {
  await page.setViewportSize({ width: 1120, height: 760 });
  await page.goto('/collection');
  await page.getByRole('button', { name: 'Portraits', exact: true }).click();
  const preview = page.locator('.collection-screen > .theme-sample');
  await expect(preview).toBeInViewport({ ratio: .99 });
  await expect(page.locator('.collection-grid [data-animal]')).toHaveCount(9);
  const left = await preview.boundingBox();
  const right = await page.locator('.collection-grid').boundingBox();
  expect(left!.x + left!.width).toBeLessThan(right!.x);
  expect(left!.y).toBeLessThan(right!.y + right!.height);
});
