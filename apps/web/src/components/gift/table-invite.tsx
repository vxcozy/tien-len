'use client';

import { useEffect, useRef, useState } from 'react';
import { shareTable } from '../../lib/table-invite';
import { playSound } from '../../lib/sounds';
import { Fireworks } from './fireworks';
import { MoonlitScene } from './moonlit-scene';

export function TableInvite({ code, full, connected, bestOf }: {
  code: string; full: boolean; connected: boolean; bestOf?: 3 | 5;
}) {
  const wasFull = useRef(false);
  useEffect(() => {
    if (full && !wasFull.current) playSound('moon-glass');
    wasFull.current = full;
  }, [full]);

  return (
    <header className="moon-ticket">
      <div className="moon-banner">
        <MoonlitScene />
        {full && <Fireworks />}
      </div>
      <div className="moon-ticket-body">
        <h1>Table for Two</h1>
        {bestOf && <p className="date-rules">Date Night · Best of {bestOf} · First to {Math.ceil(bestOf / 2)} wins</p>}
        <p className="moon-code">Room <span className="select-all">{code}</span></p>
        {full ? <div role="status">Both seats taken</div> : <ShareSeat code={code} connected={connected} />}
      </div>
    </header>
  );
}

function ShareSeat({ code, connected }: { code: string; connected: boolean }) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof shareTable>> | null>(null);
  const [sharing, setSharing] = useState(false);

  async function invite() {
    setSharing(true);
    setResult(null);
    try {
      setResult(await shareTable(window.location.origin, code, navigator));
    } finally {
      setSharing(false);
    }
  }

  let message = 'Anyone with the link or code can take the open seat.';
  if (result?.status === 'copied') message = 'Link copied. Send it to your favorite player.';
  if (result?.status === 'shared') message = 'Waiting for your guest…';
  return (
    <>
      <button className="btn-primary" disabled={sharing || !connected} onClick={invite}>
        {sharing ? 'Opening invitation…' : 'Invite someone'}
      </button>
      <div role="status">
        {result?.status === 'manual' ? (
          <label>Copy this invitation
            <input readOnly value={result.url} onFocus={e => e.target.select()} />
          </label>
        ) : message}
      </div>
    </>
  );
}
