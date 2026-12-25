import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { DailyBoard } from '../src/components/collection/daily-board';
import { dailyGoals } from '../src/lib/challenges';
import { newCollection, type Collection } from '../src/lib/collection';

const fresh = newCollection('2026-12-25');
const goals = dailyGoals(fresh);

function render(profile: Collection, saved = true) {
  return renderToStaticMarkup(<DailyBoard profile={profile} saved={saved} />);
}

test('waits for the local date without showing stale goals or reward states', () => {
  const html = render(newCollection(''));
  assert.match(html, /role="status">Loading/);
  assert.doesNotMatch(html, /<progress|data-lit|data-unlocked/);
});

test('a fresh day shows three named goals, the earning rules and one link to equip', () => {
  const html = render(fresh);
  assert.equal(goals.length, 3);
  assert.equal(html.match(/data-lit="false"/g)?.length, 3);
  assert.equal(html.match(/<progress/g)?.length, 3);
  for (const goal of goals) {
    assert.ok(html.includes(`aria-label="${goal.label}" value="0" max="${goal.target}"`));
    assert.ok(html.includes(`>0/${goal.target}<`));
  }
  assert.match(html, /After each game, you automatically earn <strong>1 permanent lantern/);
  assert.match(html, /only need to win if the goal says so/);
  assert.match(html, /reset at local midnight/);
  assert.match(html, /Lifetime lanterns <strong>0</);
  assert.deepEqual(html.match(/href="[^"]+"/g), ['href="/collection?category=back"']);
  assert.doesNotMatch(html, /Session only|Unlocked|<button/);
});

test('a partial goal stays dark and only the completed goal lights up', () => {
  const [partial, done] = goals;
  const progress = { [partial.id]: partial.target - 1, [done.id]: done.target };
  const html = render({ ...fresh, progress, lanterns: 1 });
  const rows = html.match(/<li class="daily-goal">.*?<\/li>/g) ?? [];
  assert.equal(rows.length, 3);
  assert.match(rows[0], /data-lit="false"/);
  assert.ok(rows[0].includes(`>${partial.target - 1}/${partial.target}<`));
  assert.match(rows[1], /data-lit="true".*aria-valuetext="[^"]+, complete"/);
  assert.match(rows[2], /data-lit="false"/);
  assert.equal(html.match(/>Unlocked</g)?.length, 1);
});

test('three completed goals illuminate three lanterns without granting the four-lantern prize', () => {
  const progress = Object.fromEntries(goals.map(goal => [goal.id, goal.target]));
  const html = render({ ...fresh, progress, lanterns: 3 });
  assert.equal(html.match(/data-lit="true"/g)?.length, 3);
  assert.equal(html.match(/, complete"/g)?.length, 3);
  assert.match(html, /Lifetime lanterns <strong>3</);
  assert.equal(html.match(/>Locked</g)?.length, 2);
});

test('each real preview shows its exact threshold and uses lifetime earnings even on a fresh day', () => {
  for (const lanterns of [0, 1, 3, 4, 8, 9]) {
    const html = render({ ...fresh, lanterns });
    assert.doesNotMatch(html, /data-lit="true"/);
    const rewards = html.match(/<li>[\s\S]*?<\/li>/g) ?? [];
    assert.equal(rewards.length, 3);
    for (const [id, name, cost] of [
      ['lotus', 'Lotus Light', 1], ['koi', 'River Koi', 4], ['dragon', 'Golden Dragon', 9],
    ] as const) {
      const preview = rewards.find(row => row.includes(`data-back="${id}"`));
      assert.ok(preview, id);
      assert.ok(preview.includes(`>${name}<`));
      assert.ok(preview.includes(`>${cost} ${cost === 1 ? 'lantern' : 'lanterns'}<`));
      assert.ok(preview.includes(lanterns >= cost ? '>Unlocked<' : '>Locked<'), `${id} at ${lanterns}`);
    }
  }
});

test('unavailable storage warns about session progress without promising persistence', () => {
  const html = render({ ...fresh, lanterns: 4 }, false);
  assert.match(html, /Session only.*can’t save your progress/);
  assert.doesNotMatch(html, /permanent/);
  assert.match(html, /Lifetime lanterns <strong>4</);
  assert.equal(html.match(/>Unlocked</g)?.length, 2);
});
