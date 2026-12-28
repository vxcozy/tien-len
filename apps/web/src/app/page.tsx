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
      <div className="home-shortcuts">
        <Link className="collection-link" href="/collection" aria-label={`Collection, level ${levelFor(profile.xp)}`}>
          <Avatar name="You" portrait={profile.equipped.portrait} size="sm" />
          <span>Collection<small>{levelFor(profile.xp)}</small></span>
        </Link>
        <Link className="voyage-link" href="/adventure" aria-label="Daily Solo Adventure">
          <svg viewBox="0 0 32 30" width="28" fill="currentColor" aria-hidden="true">
            <path d="M14 1v17H4Q10 12 14 1M17 3q9 5 10 15H17Z" fill="#ffedb6"/>
            <path d="M1 20h30l-6 6H7Z" fill="#ff9872"/>
            <path d="M3 28h26l-9 2H9Z"/>
          </svg>
          <span>Adventure{profile.adventurePlaces.length > 0 && <small>{profile.adventurePlaces.length}/3</small>}</span>
        </Link>
        <HarborGift opened={profile.moonlitGift} saved={saved}
          equipped={profile.equipped.theme === 'moonlit' && profile.equipped.back === 'moonlit'}
          onPlay={() => router.push('/game/solo')} />
        <Link className="practice-link" href="/practice" onClick={() => void unlockSound()}>
          <svg viewBox="0 0 36 36" width="34" aria-hidden="true">
            <rect x="2" y="7" width="20" height="27" rx="4" transform="rotate(-15 12 20)" fill="#ca283e" stroke="#ffd177" strokeWidth="2"/>
            <g transform="rotate(12 22 16)">
              <rect x="11" y="2" width="21" height="29" rx="4" fill="#fff2ce" stroke="#ffc25b" strokeWidth="1.5" />
              <path d="M21.5 8L28 16L21.5 24L15 16Z" fill="#e73742"/>
            </g>
          </svg>
          <span>Practice</span>
        </Link>
        <Panel title="Daily challenges" trigger={<GoalBadge profile={profile} />}>
          <DailyBoard profile={profile} saved={saved} />
        </Panel>
      </div>
      <div className="home-menu">
        <header className="home-brand">
          <Dealer />
          <h1 className="sr-only" aria-label="Tien Len" lang="vi">Tiến Lên</h1>
          <p className="sr-only">Vietnamese card game</p>
        </header>
        <div className="home-modes">
          <button type="button" className="btn-primary mode" onClick={() => { unlockSound(); router.push('/game/solo'); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 4Q5 1 8 3L21 11Q23 12 21 14L8 22Q5 23 5 20Z"/></svg>
            <span>Solo</span>
          </button>
          <button type="button" className="btn-secondary mode" onClick={() => router.push('/lobby')}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
              <circle cx="9" cy="8" r="4"/><path d="M1 21a8 8 0 0 1 16 0ZM15 5a4 4 0 1 1 0 7q2-4 0-7M16 14q7 0 7 7h-4q0-4-3-7"/>
            </svg>
            <span>Multiplayer</span>
          </button>
        </div>
        <div className="home-options">
          <DifficultyPicker value={difficulty} onChange={setDifficulty} />
          <Panel title="How to play" trigger={<><span aria-hidden="true" className="help-mark">?</span>How to play</>}>
            <div className="rule-book">
              <p>Be the first to empty your hand. Play Solo against three rivals or with 2–8 players in a room.</p>
              <Link href="/practice" className="btn-primary" onClick={() => void unlockSound()}>
                Try 6 practice hands <span aria-hidden="true">›</span>
              </Link>
              <details open>
                <summary>Card order</summary>
                <p>From low to high, 3 through ace, then 2. When ranks tie, the higher suit wins.</p>
                <div className="suit-order" aria-label="Spades, clubs, diamonds, hearts">
                  <span>♠</span>‹<span>♣</span>‹<span>♦</span>‹<span>♥</span>
                </div>
              </details>
              <details>
                <summary>Opening, playing and passing</summary>
                <p>Play moves counterclockwise. The player to your right goes after you.</p>
                <p>If you hold the 3♠, include it in the first play. Follow the turn indicator if it wasn’t dealt.</p>
                <p>Beat a single, pair, triple or straight with a higher play of the same type and length. Straights need at least three consecutive ranks and can’t include a 2.</p>
                <p>Pass to sit out until the table clears. When everyone else passes, the last player to play leads again.</p>
              </details>
              <details>
                <summary>Beating a 2 with a bomb</summary>
                <p>Four of a kind or three consecutive pairs beat a single 2. Four consecutive pairs beat a pair of 2s.</p>
              </details>
              <details>
                <summary>Controls and hints</summary>
                <p>Tap cards or swipe across a row in Grid view. Start on a selected card to deselect a range. Slide back to adjust, then lift to confirm your selection.</p>
                <p>In Solo, Hint selects a move. Tap Play to use it or Clear to start over.</p>
                <p>Tap the speaker to mute the game. On supported phones, open Play history to turn on card vibration.</p>
              </details>
              <details>
                <summary>Rivals and turn timers</summary>
                <p>Choose Relaxed, Classic or Expert on Home. Tap the game number to see rivals and scores. Rematch keeps your seats and lets the winner lead. New rivals resets the scores.</p>
                <p>Solo has no time limit. Multiplayer gives you 30 seconds by default. When time runs out, you pass or lead with your lowest card.</p>
              </details>
              <details>
                <summary>XP and daily challenges</summary>
                <p>Finish a game for 20 XP, win for 20 more and earn a daily bonus of 20 XP for finishing two games. Every 100 XP adds a level.</p>
                <p>Open Daily for three challenges. Check Play history to see progress and finish the game to count your plays toward exclusive card backs.</p>
              </details>
              {process.env.NEXT_PUBLIC_DESIGN_PREVIEW === '1' && <a className="design-demo-link" href="/design/">Design demo</a>}
            </div>
          </Panel>
        </div>
      </div>
    </main>
  );
}
