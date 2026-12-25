import { test, expect } from '@playwright/test';

test('a received note stays with the gift until it closes', async ({ page }) => {
  await page.goto('/#gift=Meet+me+by+the+lanterns');
  const dialog = page.getByRole('dialog', { name: 'Moonlit Harbor gift' });
  await dialog.getByRole('button', { name: 'Open your gift' }).click();
  await expect(dialog).toContainText('Meet me by the lanterns');
  await dialog.getByRole('button', { name: 'Write a note' }).click();
  await dialog.getByRole('button', { name: 'Back to the harbor' }).click();
  await expect(dialog).toContainText('Meet me by the lanterns');

  await dialog.getByRole('button', { name: 'Close gift' }).click();
  await expect(page).toHaveURL('/');
  await page.getByRole('button', { name: 'Revisit Moonlit Harbor' }).click();
  await expect(dialog.getByRole('heading')).toHaveText('Moonlit Harbor');
  await expect(dialog).not.toContainText('Meet me by the lanterns');
});

test('copy retries show only the latest clipboard result', async ({ page }) => {
  await page.addInitScript(() => {
    let attempts = 0;
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText() {
          if (++attempts === 2) throw new Error('Clipboard permission denied');
        },
      },
    });
  });
  await page.goto('/#gift');
  const dialog = page.getByRole('dialog', { name: 'Moonlit Harbor gift' });
  await dialog.getByRole('button', { name: 'Open your gift' }).click();
  await dialog.getByRole('button', { name: 'Write a note' }).click();
  const copy = dialog.getByRole('button', { name: 'Copy gift link' });
  const status = dialog.getByRole('status');
  const fallback = status.getByRole('textbox');
  await copy.click();
  await expect(status).toContainText('Link copied');
  await copy.click();
  await expect(fallback).toHaveValue(new URL('/#gift', page.url()).href);
  await expect(status).not.toContainText('Link copied');
  await copy.click();
  await expect(status).toContainText('Link copied');
  await expect(fallback).toHaveCount(0);
  await dialog.getByLabel('Your note').fill('One more hand?');
  await expect(status).toBeEmpty();
});
