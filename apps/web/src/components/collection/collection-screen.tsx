'use client';

import { useState } from 'react';
import { Harbor } from '../harbor';
import Link from 'next/link';
import { dailyGoals } from '../../lib/challenges';
import {
  catalog, categories, isUnlocked, levelFor, type Category, type EquipChoice, type Loadout, type Profile,
} from '../../lib/collection';
import { Avatar } from '../game/avatar';
import { CardBack } from './card-back';
import { StyleLocker } from './style-locker';
import { TableArt } from './table-art';

type Props = {
  initialCategory?: Category;
  profile: Profile;
  onEquip: (choice: EquipChoice) => void;
  onBack: () => void;
  saved: boolean;
};

const labels = { theme: 'Themes', back: 'Card backs', portrait: 'Portraits' };

// Only the current category is on trial. Never carry a locked preview into another choice.
export function selectionFor(profile: Profile, category: Category, id: string) {
  const item = catalog[category].find(entry => entry.id === id);
  const preview = item ? { ...profile.equipped, [category]: item.id } : profile.equipped;
  const equipped = id === profile.equipped[category];
  const unlocked = isUnlocked(profile, category, id);
  const choice = item && unlocked && !equipped ? { category, id: item.id } : null;
  return { item, preview, equipped, unlocked, choice };
}

function Progress({ profile }: { profile: Profile }) {
  const { xp, games, wins, dailyGames } = profile;
  const today = Math.min(2, dailyGames);
  const goals = dailyGoals(profile);
  return (
    <section className="collection-progress" aria-label="Your progress">
      <div>
        <strong>Level {levelFor(xp)}</strong>
        <span>{games} {games === 1 ? 'game' : 'games'} · {wins} {wins === 1 ? 'win' : 'wins'}</span>
        <b>{xp} XP</b>
      </div>
      <progress aria-label="XP this level" value={xp % 100} max={100} />
      <div>
        <span>{100 - xp % 100} XP to next level</span>
        <span>100 XP per level</span>
      </div>
      <div className="collection-daily">
        <span>Finish 2 games today</span>
        <b>{today}/2</b>
        <strong>{today === 2 && '✓ '}+20 XP</strong>
      </div>
      <details className="collection-goals">
        <summary>
          <b>{profile.lanterns} {profile.lanterns === 1 ? 'lantern' : 'lanterns'}</b>
          Daily challenges
        </summary>
        {goals.length ? (
          <>
            <ul>
              {goals.map(({ id, label, progress, target }) => (
                <li key={id}>
                  <span>{label}</span>
                  <b>{progress === target && '✓ '}{progress}/{target}</b>
                </li>
              ))}
            </ul>
            <p>Earn 1 lantern per completed goal when the game ends. Goals reset at local midnight.</p>
          </>
        ) : <p role="status">Loading today’s challenges…</p>}
      </details>
    </section>
  );
}

function Sample({ look, miniature = false }: { look: Loadout; miniature?: boolean }) {
  return (
    <span className="theme-sample" data-theme={look.theme} aria-hidden="true">
      <TableArt theme={look.theme} />
      {!miniature && <>
        <span className="collection-felt" />
        <span className="collection-host">
          <Avatar key={look.portrait} name="You" portrait={look.portrait} size="lg" mood="happy" />
        </span>
        <span className="collection-fan" key={look.back}>
          <CardBack back={look.back} />
          <CardBack back={look.back} />
          <CardBack back={look.back} />
        </span>
      </>}
    </span>
  );
}

function Swatch({ category, look }: { category: Category; look: Loadout }) {
  if (category === 'theme') return <Sample look={look} miniature />;
  if (category === 'back') return <span className="collection-back"><CardBack back={look.back} /></span>;
  return <Avatar name="You" portrait={look.portrait} size="lg" />;
}

function Lock() {
  return (
    <svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor" aria-hidden="true">
      <path d="M3 7V5a4 4 0 1 1 8 0v2" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="1" y="6" width="12" height="9" rx="2" />
    </svg>
  );
}

export function CollectionScreen({ initialCategory = 'theme', profile, onEquip, onBack, saved }: Props) {
  const [category, setCategory] = useState<Category>(initialCategory);
  const [trial, setTrial] = useState<string | null>(null);
  const selected = trial ?? profile.equipped[category];
  const items = catalog[category];
  const { item: current, preview, equipped, choice } = selectionFor(profile, category, selected);

  function equipCurrent() {
    if (!choice) return;
    onEquip(choice);
    setTrial(null);
  }

  return (
    <main className="collection-screen">
      <Harbor showBoats />
      <header>
        <button className="btn-utility" type="button" onClick={onBack}>Back</button>
        <h1>Collection</h1>
      </header>
      <Link className="album-link" href="/keepsakes">
        <span aria-hidden="true">♥</span> Keepsakes
        <small>{profile.keepsakes.length ? `${profile.keepsakes.length} saved` : 'Table for Two'} ›</small>
      </Link>
      <StyleLocker />
      <Progress profile={profile} />
      <Sample look={preview} />

      <div className="collection-categories" role="group" aria-label="Choose a category">
        {categories.map(key => (
          <button key={key} type="button" aria-pressed={category === key}
            onClick={() => { setCategory(key); setTrial(null); }}>
            {labels[key]}
          </button>
        ))}
      </div>
      <div className="collection-grid" data-category={category} role="group" aria-label={labels[category]}>
        {items.map(item => {
          const state = selectionFor(profile, category, item.id);
          const status = state.equipped ? 'Equipped' : state.unlocked ? 'Unlocked' : 'Locked';
          return (
            <button key={item.id} type="button" aria-pressed={item.id === selected}
              aria-label={`${item.name}, ${status}, ${item.goal}`} onClick={() => setTrial(item.id)}>
              <span className="collection-art" aria-hidden="true">
                <Swatch look={state.preview} category={category} />
                {(state.equipped || !state.unlocked) && (
                  <span className="collection-badge">{state.equipped ? '✓' : <Lock />}</span>
                )}
              </span>
              <b>{item.name}</b>
              <span>{item.goal}</span>
            </button>
          );
        })}
      </div>
      <p className="collection-note">
        Daily bonus once per local day.<br />
        {saved ? 'Progress saved in this browser only.' : 'Session only. Progress won’t be saved.'}
      </p>
      <div className="collection-action">
        <div role="status" aria-atomic="true">
          <small>{equipped ? 'Equipped' : choice ? 'Preview' : 'Locked preview'}</small>
          <strong>{current?.name}</strong>
          {!equipped && !choice && <span>{current?.goal}</span>}
        </div>
        <button type="button" className="btn-primary" disabled={!choice} onClick={equipCurrent}>
          {equipped ? '✓ Equipped' : choice ? 'Equip' : 'Locked'}
        </button>
      </div>
    </main>
  );
}
