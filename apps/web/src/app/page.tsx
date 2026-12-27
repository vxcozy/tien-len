'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCollection } from '../stores/collection-store';
import { levelFor } from '../lib/collection';
import { Avatar } from '../components/game/avatar';
import { Dealer } from '@/components/dealer';
import { Harbor } from '@/components/harbor';
import { Panel } from '@/components/game/panel';
import { DifficultyPicker } from '@/components/game/solo-series';
import { DailyBoard } from '@/components/collection/daily-board';
import { GoalBadge } from '@/components/collection/challenge-progress';
import { HarborGift } from '@/components/gift/harbor-gift';
import { useGameStore } from '@/stores/game-store';
import { unlockSound } from '@/lib/sounds';

export default function HomePage() {
  const router = useRouter();
  const difficulty = useGameStore(state => state.difficulty);
  const setDifficulty = useGameStore(state => state.setDifficulty);
  const { profile, saved } = useCollection();

  return (
    <main className="home-screen home-port">
      <Harbor showBoats />
      <Link className="collection-link" href="/collection" aria-label={`Collection, level ${levelFor(profile.xp)}`}>
        <Avatar name="You" portrait={profile.equipped.portrait} size="sm" />
        <span>Collection<small>Level {levelFor(profile.xp)}</small></span>
      </Link>
      <Link className="voyage-link" href="/adventure" aria-label="Daily Solo Adventure">
        <svg viewBox="0 0 32 30" width="28" fill="currentColor" aria-hidden="true">
          <path d="M14 1v17H4Q10 12 14 1M17 3q9 5 10 15H17Z" fill="#ffedb6"/>
          <path d="M1 20h30l-6 6H7Z" fill="#ff9872"/>
          <path d="M3 28h26l-9 2H9Z"/>
        </svg>
        <span>Adventure<small>{profile.adventurePlaces.length ? `${profile.adventurePlaces.length}/3 stops` : 'Daily solo'}</small></span>
      </Link>
      <HarborGift opened={profile.moonlitGift} saved={saved}
        equipped={profile.equipped.theme === 'moonlit' && profile.equipped.back === 'moonlit'}
        onPlay={() => router.push('/game/solo')} />
      <div className="daily-entry">
        <Panel title="Daily challenges" trigger={<GoalBadge profile={profile} />}>
          <DailyBoard profile={profile} saved={saved} />
        </Panel>
      </div>
      {process.env.NEXT_PUBLIC_DESIGN_PREVIEW === '1' && (
        <a className="design-demo-link" href="/design/">
          Design demo
        </a>
      )}
      <div className="home-menu">
        <header className="home-brand">
          <Dealer />
          <h1 className="sr-only" aria-label="Tien Len" lang="vi">Tiến Lên</h1>
          <p className="sr-only">Vietnamese card game</p>
        </header>
        <div className="home-modes">
          <button type="button" className="btn-primary mode" onClick={() => { unlockSound(); router.push('/game/solo'); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 4Q5 1 8 3L21 11Q23 12 21 14L8 22Q5 23 5 20Z"/></svg>
            Solo
          </button>
          <button type="button" className="btn-secondary mode" onClick={() => router.push('/lobby')}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
              <circle cx="9" cy="8" r="4"/><path d="M1 21a8 8 0 0 1 16 0ZM15 5a4 4 0 1 1 0 7q2-4 0-7M16 14q7 0 7 7h-4q0-4-3-7"/>
            </svg>
            Multiplayer
          </button>
        </div>
        <div className="home-options">
          <DifficultyPicker value={difficulty} onChange={setDifficulty} />
          <Panel title="How to play" trigger={<><span aria-hidden="true" className="help-mark">?</span>How to play</>}>
            <div className="space-y-4 text-base leading-relaxed">
              <p>Empty your hand first. Play solo against three opponents or invite friends to a room for 2–8 players.</p>
              <Link href="/practice" className="btn-primary flex min-h-12 items-center justify-center gap-2 text-lg focus-visible:outline-2 focus-visible:outline-offset-4"
                onClick={() => void unlockSound()}>Try 6 practice hands <span aria-hidden="true">›</span></Link>
              <p><strong>Solo rivals.</strong> Choose Relaxed, Classic or Expert on Home. Tap the game number to see your rivals and table scores. Rematch to keep your seats and let the winner lead. Choose New rivals to reset the scores.</p>
              <p><strong>Select cards.</strong> Tap cards or swipe across a row in Grid view. Start on a selected card to deselect a range. Slide back to adjust, then lift to confirm your selection. Tap Play to play the cards or Clear to start over.</p>
              <p><strong>Sound and touch.</strong> Tap the speaker to mute the game. On supported phones, open Play history to turn on Card vibration for selections and landings.</p>
              <p><strong>Try a hint in Solo.</strong> Tap Hint to select a move, then Play to use it or Clear to pick your own cards.</p>
              <p><strong>Fill your collection.</strong> Finish a game for 20 XP, earn 20 more for winning and get a daily bonus of 20 XP for finishing two games. Every 100 XP adds a level.</p>
              <p><strong>Earn lanterns.</strong> Open Daily for three challenges. Check Play history during a game to see progress. Finish the game to count your plays toward exclusive card backs.</p>
              <p><strong>Multiplayer clock.</strong> You have 30 seconds by default. When time runs out, you pass or lead with your lowest card. Solo has no time limit.</p>
              <p><strong>Opening move.</strong> If you hold the 3♠, include it in the first play of a new game. Follow the turn indicator when it wasn’t dealt.</p>
              <p><strong>Beat the table.</strong> Match the type and length with a higher single, pair, triple or straight. Straights need at least three consecutive ranks and can’t include a 2.</p>
              <p><strong>Card order.</strong> From low to high, 3 through ace, then 2. Suits break ties in this order — ♠, ♣, ♦, ♥.</p>
              <p><strong>Pass.</strong> Sit out until the table clears. When everyone else passes, the last player to play leads again.</p>
              <p><strong>Bombs.</strong> Four of a kind or three consecutive pairs beat a single 2. Four consecutive pairs beat a pair of 2s.</p>
            </div>
          </Panel>
        </div>
      </div>
    </main>
  );
}
