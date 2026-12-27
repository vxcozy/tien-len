import { readFile } from 'node:fs/promises';
import { test, expect, type Locator, type Page, type TestInfo } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const cards = (page: Page) => page.getByRole('group', { name: 'Hand cards' }).getByRole('button');
const turn = (page: Page) => page.getByText('Your Turn!', { exact: true });

function watch(page: Page, errors: string[]) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => {
    if (msg.type() === 'error') console.error(page.url(), msg.text().slice(0, 240));
  });
  page.on('response', response => {
    if (response.status() >= 500) errors.push(response.status() + ' ' + response.url());
  });
}

async function press(target: Locator) {
  if (test.info().project.use.hasTouch) await target.tap();
  else await target.click();
}

async function capture(page: Page, info: TestInfo, name: string) {
  await page.screenshot({ path: info.outputPath(name + '.jpg'), scale: 'css', quality: 75 });
}

// A card's center is often behind its neighbor. Use a visible point on the
// actual rendered card and send pointer input there, including on touch screens.
async function exposedPoints(page: Page) {
  return cards(page).evaluateAll(elements => elements.map(card => {
    const rect = card.getBoundingClientRect();
    let best = 0;
    let point = null;
    for (let y = Math.ceil(rect.top + 12); y < rect.bottom - 10; y += 12) {
      let start = 0;
      for (let x = Math.ceil(rect.left); x <= rect.right + 1; x += 2) {
        if (card.contains(document.elementFromPoint(x, y))) {
          if (!start) start = x;
          if (x - start > best) {
            best = x - start;
            point = { x: Math.floor((start + x) / 2), y };
          }
        } else start = 0;
      }
    }
    return point;
  }));
}

async function selectFirst(page: Page) {
  const first = cards(page).first();
  await expect(first).toBeEnabled();
  await expect(first).not.toHaveClass(/cursor-not-allowed/);
  await first.waitFor({ state: 'visible' });
  await expect.poll(async () => (await exposedPoints(page))[0]).toBeTruthy();
  const point = (await exposedPoints(page))[0]!;
  if (test.info().project.use.hasTouch) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
  await expect(button(page, 'Play 1')).toBeVisible();
}

async function checkHand(page: Page) {
  await expect(cards(page)).toHaveCount(13);
  // A second face used to cover every rank on WebKit while clicks still worked.
  await expect(cards(page).locator('.card-back-pattern')).toHaveCount(0);
  await expect.poll(() => cards(page).evaluateAll(hand => hand.filter(card => {
    const rank = card.querySelector('[data-rank]');
    if (!rank) return false;
    const rect = rank.getBoundingClientRect();
    return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === rank;
  }).length)).toBe(13);
  await expect.poll(async () => (await exposedPoints(page)).filter(Boolean).length).toBe(13);
  for (const name of ['Sort', 'Pass', 'Play']) await expect(button(page, name)).toBeInViewport({ ratio: 0.99 });
}

test('home, solo, sort, selection and a legal move', async ({ page }, info) => {
  const errors: string[] = [];
  watch(page, errors);
  await page.goto('/');
  await expect(button(page, 'Multiplayer')).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Tien Len' }).locator('../..')).toHaveCSS('opacity', '1');
  await capture(page, info, 'home');
  await press(button(page, 'Solo'));
  await expect(page).toHaveURL(/\/game\/solo$/);
  await checkHand(page);
  const hand = await cards(page).allTextContents();
  await press(button(page, 'Sort'));
  await expect.poll(() => cards(page).allTextContents()).toEqual([...hand].reverse());
  await press(button(page, 'Sort'));
  await expect.poll(() => cards(page).allTextContents()).toEqual(hand);
  await expect(turn(page)).toBeVisible({ timeout: 30000 });
  await capture(page, info, 'solo');
  await selectFirst(page);
  if (await button(page, 'Play 1').isEnabled()) {
    await press(button(page, 'Play 1'));
    await expect(cards(page)).toHaveCount(12);
  } else {
    await expect(button(page, 'Pass')).toBeEnabled();
    await press(button(page, 'Pass'));
    await expect(button(page, 'Play')).toBeVisible();
  }
  await press(button(page, 'Back to home'));
  await expect(button(page, 'Solo')).toBeVisible();
  expect(errors).toEqual([]);
});

async function finishHand(host: Page, guest: Page, info: TestInfo) {
  await Promise.race([turn(host).waitFor(), turn(guest).waitFor()]);
  const [lead, other] = await turn(host).isVisible() ? [host, guest] : [guest, host];
  for (let remaining = 13; remaining > 0; remaining--) {
    await expect(turn(lead)).toBeVisible();
    await expect(button(lead, 'Pass')).toBeDisabled();
    await expect(cards(lead)).toHaveCount(remaining);
    await selectFirst(lead);
    await press(button(lead, 'Play 1'));
    if (remaining > 1) {
      await expect(turn(other)).toBeVisible();
      if (remaining === 13) {
        const table = other.getByRole('group', { name: 'Cards on the table' });
        await expect(table).toBeInViewport({ ratio: 0.99 });
        await expect(table.locator('.card-back-pattern')).toHaveCount(0);
        await capture(other, info, 'played');
      }
      await press(button(other, 'Pass'));
    }
  }
  await expect(lead.getByText('You Won!', { exact: true })).toBeVisible();
  await expect(other.getByText('Game Over', { exact: true })).toBeVisible();
  return lead;
}

test('Table for Two lets each partner keep a private postcard and download the winning play', async ({ page: host, browser }, info) => {
  const guest = await browser.newPage();
  const errors: string[] = [];
  watch(host, errors);
  watch(guest, errors);
  try {
    await host.goto('/together');
    await host.getByRole('radio', { name: 'Single' }).check();
    await host.getByLabel('Your name').fill('Bảo');
    await press(button(host, 'Create a table'));
    await expect(host).toHaveURL(/\/lobby\/[A-Z2-9]{6}$/);
    await guest.goto('/together/' + host.url().split('/').pop());
    await guest.getByLabel('Your name').fill('Mai');
    await press(button(guest, 'Join the table'));
    await press(button(guest, 'Ready Up'));
    await press(button(host, 'Start Game'));
    const make = button(host, 'Make a keepsake');
    await expect(cards(host).first().or(make)).toBeVisible();
    const instant = await make.isVisible();
    if (!instant) {
      await press(button(host, 'Send a heart to Mai'));
      await expect(guest.getByText('A heart from Bảo', { exact: true })).toBeVisible();
      await press(button(guest, 'Send a heart to Bảo'));
      await finishHand(host, guest, info);
    }
    await press(make);
    const art = host.locator('.keepsake-card');
    await expect(art).toHaveAccessibleName(instant ? /Instant win/ : /Winning play .*1 heart exchange/);
    const caption = 'Một ván nữa? ♥';
    await host.getByLabel(/A line to remember/).fill(caption);
    await press(button(host, 'Save to album'));
    await expect(host.getByText(/Saved in Collection/)).toBeVisible();
    await press(button(guest, 'Make a keepsake'));
    await expect(guest.getByLabel(/A line to remember/)).toHaveValue('');
    await press(button(host, 'Close keepsake'));
    await expect(button(host, 'View keepsake')).toBeVisible();

    await host.goto('/collection');
    await press(host.getByRole('link', { name: /Keepsakes/ }));
    await expect(host).toHaveURL('/keepsakes');
    await host.reload();
    await press(host.getByRole('button', { name: caption }));
    await expect(art).toHaveAccessibleName(/Một ván nữa\? ♥/);
    await expect(art).toBeInViewport({ ratio: .99 });
    await capture(host, info, 'postcard');
    const downloading = host.waitForEvent('download');
    await press(button(host, 'Download PNG'));
    const download = await downloading;
    expect(download.suggestedFilename()).toBe('moonlit-harbor.png');
    const png = await readFile(await download.path());
    expect(png.toString('ascii', 1, 4)).toBe('PNG');
    // A valid PNG can still be missing the nested harbor SVG or the winning play.
    const picture = await host.evaluate(async data => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 552;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(image, 0, 0, 400, 552);
      const sky = ctx.getImageData(20, 20, 1, 1).data;
      const moon = ctx.getImageData(200, 40, 1, 1).data;
      const play = ctx.getImageData(185, 415, 30, 44).data;
      return {
        width: image.naturalWidth, height: image.naturalHeight,
        moonlit: sky[2] > sky[0] && moon[0] > 220,
        ink: play.some((value, i) => i % 4 === 1 && value < 120),
      };
    }, png.toString('base64'));
    expect(picture).toEqual({ width: 1200, height: 1656, moonlit: true, ink: true });

    await press(button(host, 'Remove…'));
    await press(button(host, 'Cancel'));
    await press(button(host, 'Remove…'));
    await press(button(host, 'Remove'));
    await expect(host.getByText('Two seats under the moon')).toBeVisible();
    await host.reload();
    await expect(host.getByText('Two seats under the moon')).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await guest.close();
  }
});

test('two players can finish a hand, reconnect and play again', async ({ page: host, browser }, info) => {
  const errors: string[] = [];
  const guest = await browser.newPage();
  watch(host, errors);
  watch(guest, errors);
  try {
    await host.goto('/lobby');
    await host.getByPlaceholder('Enter your name').fill('Minh');
    await expect(button(host, 'Join Room')).toBeDisabled();
    await press(button(host, 'Create Room'));
    await expect(host).toHaveURL(/\/lobby\/[A-Z2-9]{6}$/);
    const code = host.url().split('/').pop()!;
    await guest.goto('/lobby');
    await guest.getByPlaceholder('Enter your name').fill('Linh');
    await guest.getByPlaceholder('Enter 6-character code').fill(code.toLowerCase());
    await press(button(guest, 'Join Room'));
    const ready = button(guest, 'Ready Up');
    const start = button(host, 'Start Game');
    await expect(ready).toBeVisible();
    await expect(start).toBeDisabled();
    await expect(button(guest, 'Copy')).toBeInViewport({ ratio: 0.99 });
    await expect(button(guest, 'Copy').locator('../../..')).toHaveCSS('opacity', '1');
    await expect(guest.getByText(code, { exact: true })).toBeInViewport({ ratio: 0.99 });
    await capture(guest, info, 'room');
    await press(ready);
    await press(start);
    const replay = button(host, 'Play Again');
    // A legitimate instant win can occur on the deal.
    await expect(cards(host).first().or(replay)).toBeVisible();
    if (await replay.isVisible()) {
      await press(replay);
      await press(ready);
      await press(start);
    }
    await Promise.all([checkHand(host), checkHand(guest)]);
    const before = await cards(guest).allTextContents();
    await guest.reload();
    await checkHand(guest);
    await expect.poll(() => cards(guest).allTextContents()).toEqual(before);
    await capture(guest, info, 'rejoined');
    const lead = await finishHand(host, guest, info);
    await expect(host.getByText('#2', { exact: true }).locator('..')).toHaveCSS('opacity', '1');
    await capture(host, info, 'results');
    await press(replay);
    await expect(ready).toBeVisible();
    await expect(start).toBeDisabled();
    await press(ready);
    await press(start);
    await Promise.all([checkHand(host), checkHand(guest)]);
    await expect(turn(lead)).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    await guest.close();
  }
});
