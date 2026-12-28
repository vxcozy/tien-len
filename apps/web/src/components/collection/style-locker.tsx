'use client';

import { locker, packs, unlocked, useStyleLocker, victories } from '../../stores/style-locker';
import { reactionLabels, Sticker } from '../game/reaction-art';
import { VictoryArt } from '../game/victory-effect';

type Item = typeof packs[number] | typeof victories[number];

export function StyleLocker() {
  const { pack, victory, profile, saved } = useStyleLocker();

  function choice(item: Item) {
    const category = 'stickers' in item ? 'pack' : 'victory';
    const equipped = item.id === (category === 'pack' ? pack.id : victory.id);
    const earned = unlocked(item, profile);
    const goal = item.stat === 'xp' ? 'XP' : item.goal === 1 ? 'game' : item.stat;
    const content = <>
      <span className="locker-swatch" aria-hidden="true">
        {'stickers' in item
          ? item.stickers.map(kind => <Sticker key={kind} kind={kind} />)
          : <VictoryArt id={item.id} />}
      </span>
      <span>
        <strong>{item.name}</strong>
        {'stickers' in item && <span>{item.stickers.map(kind => reactionLabels[kind]).join(' · ')}</span>}
        {!earned && <span>Locked · {profile[item.stat]}/{item.goal} {goal}</span>}
      </span>
    </>;

    if (!earned) return <div className="locker-choice" key={item.id}>{content}</div>;
    return (
      <button key={item.id} className="locker-choice" type="button" aria-pressed={equipped}
        onClick={() => locker.equip(category, item.id, profile)}>
        {content}
        <b>{equipped ? '✓ Equipped' : 'Equip'}</b>
      </button>
    );
  }

  return (
    <details className="style-locker">
      <summary>
        <span aria-hidden="true"><Sticker kind={pack.stickers[0]} /></span>
        <span>Reactions &amp; victory effects<small>{pack.name} · {victory.name}</small></span>
      </summary>
      <div role="group" aria-label="Reaction packs">
        <h2>Reaction packs</h2>
        <p>Pick three extra stickers for multiplayer. Laugh, Tease and Clap stay in every pack.</p>
        {packs.map(choice)}
      </div>
      <div role="group" aria-label="Victory effects">
        <h2>Victory effects</h2>
        <p>Choose what appears around the standings when you win.</p>
        {victories.map(choice)}
      </div>
      <p role="status" className="sr-only">{pack.name} · {victory.name}</p>
      {!saved && <p role="alert">Style choices apply to this tab only.</p>}
    </details>
  );
}
