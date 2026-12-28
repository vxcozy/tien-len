'use client';

import Link from 'next/link';
import { stakes, type Stake } from '@tienlen/shared';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePublicRecord } from './use-public-record';
import { SeasonPanel } from './season-panel';
import { RecordPanel } from './record-panel';
import { Avatar } from '@/components/game/avatar';
import { Harbor } from '@/components/harbor';
import { GameScreen } from '@/components/game/game-screen';
import { useMultiplayerStore } from '@/stores/multiplayer-store';
import { unlockSound } from '@/lib/sounds';
import '../lobby/lobby.css';
import './quick.css';

export default function QuickMatch() {
  const router = useRouter();
  const store = useMultiplayerStore();
  const { gameState, roomState, waiting, error, isConnected, enterRoomPage } = store;
  const [entry, setEntry] = useState<Stake>(0);
  const stake = gameState?.settings.stake ?? entry;
  const [pending, setPending] = useState(false);
  const [alias, setAlias] = useState<string>();
  const { record, leaders, claiming, claim, issue, refresh } = usePublicRecord(
    isConnected && !gameState && !waiting ? store.socket : null,
  );
  const insufficient = !!stake && (!record || record.gold < stake);
  const retry = !store.socket && !!error;
  const nickname = gameState?.players.find(p => p.id === gameState.myPlayerId)?.name ?? alias ?? record?.nickname ?? '';
  useEffect(() => enterRoomPage(), [enterRoomPage]);

  async function search(cancel = false) {
    if (pending) return;
    setPending(true);
    void unlockSound();
    try {
      if (retry) {
        store.clearError();
        await store.connect();
      } else if (cancel) await store.cancelMatch();
      else {
        setEntry(stake);
        await store.findMatch(nickname.trim(), stake);
      }
    } finally {
      setPending(false);
    }
  }

  if (roomState?.publicMatch && gameState) {
    const canReplay = !stake || (gameState.publicRecord?.gold ?? 0) >= stake;
    return <GameScreen state={gameState} actions={store} room={roomState} code={roomState.code}
      connected={isConnected && !pending} error={error} onReplay={canReplay ? () => void search() : undefined}
      onExit={() => { store.leaveRoom(); router.replace('/lobby'); }} />;
  }

  return (
    <main className="home-screen lobby">
      <Harbor showBoats />
      <div className="harbor-sheet lobby-entry quick">
        <header className="menu-heading">
          <button type="button" aria-label="Back to multiplayer" onClick={() => router.replace('/lobby')}>‹</button>
          <h1>Quick Match</h1>
        </header>
        {roomState?.publicMatch ? (
          <p role="status">Restoring your hand…</p>
        ) : roomState ? (
          <Link href={'/lobby/' + roomState.code}>Return to your table ›</Link>
        ) : waiting ? (
          <>
            <div className="quick-seats" aria-hidden="true">
              {['You', 'Minh', 'Linh', 'Hoa'].map((name, i) => (
                <span key={name}>{i < waiting ? <Avatar name={name} size="sm" /> : '·'}</span>
              ))}
            </div>
            <div role="status">
              <p>{stake ? 'Winner Takes All · ' + stake + ' gold' : 'Ranked'}</p>
              <h2>{waiting} of 4 seats filled</h2>
              <p>{waiting === 1 ? 'Looking for another player…' : 'Dealing in a few seconds…'}</p>
            </div>
            <button type="button" className="btn-utility" disabled={pending} onClick={() => void search(true)}>
              {pending ? 'Updating…' : 'Cancel search'}
            </button>
          </>
        ) : (
          <>
            {record && <SeasonPanel season={record.season} leaders={leaders} />}
            <p>2–4 people · 15s turns</p>
            <form onSubmit={event => { event.preventDefault(); void search(); }}>
              <label htmlFor="alias">Public nickname <small>(optional)</small></label>
              <input id="alias" autoComplete="nickname" maxLength={20} value={nickname}
                spellCheck={false} onChange={event => setAlias(event.target.value)} placeholder="Player" />
              <fieldset className="entry-options" disabled={pending}>
                <legend>Table</legend>
                <div>
                  {stakes.map(value => (
                    <label key={value}>
                      <input type="radio" name="entry" value={value} checked={stake === value} onChange={() => {
                        setEntry(value);
                        if (isConnected) store.clearError();
                      }} />
                      <span>{value ? value + ' gold' : 'Ranked'}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <p className="entry-info">{stake
                ? 'Winner Takes All · First out wins the pot. Entry is charged at the deal. Leaving costs your entry. Unranked.'
                : 'Free to play. Your public nickname appears on the monthly leaderboard.'}</p>
              {isConnected && insufficient && <p role="alert">⚠ {record ? 'Short on gold? Play ranked for free.' : 'Waiting for your balance.'}</p>}
              <button type="submit" className="btn-primary" disabled={pending || (!retry && (!isConnected || insufficient))}>
                {retry ? 'Reconnect' : !isConnected ? 'Connecting…' : pending ? 'Joining…' : 'Find players'}
              </button>
            </form>
            {record && <div className="quick-wallet">
              <strong aria-live="polite">{record.gold.toLocaleString()} gold</strong>
              <button className="btn-utility" type="button" disabled={!record.canClaim || claiming || !isConnected}
                onClick={claim}>{claiming ? 'Claiming…' : record.canClaim ? 'Claim 100 gold' : '✓ Claimed today'}</button>
            </div>}
            {issue && <div role="alert">⚠ {issue} <button type="button" className="btn-utility" onClick={refresh}>Retry</button></div>}
            {record && <RecordPanel record={record} />}
          </>
        )}
        {error && <p role="alert">⚠ {error}</p>}
      </div>
    </main>
  );
}
