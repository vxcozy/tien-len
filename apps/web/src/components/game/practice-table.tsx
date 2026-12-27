'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { combinationLabel, detectCombination } from '@tienlen/engine';
import { lessons } from '../../lib/practice';
import { playSound, unlockSound } from '../../lib/sounds';
import { vibrateCard } from '../../lib/card-vibration';
import { canPlayCards, toggleCards } from '../../stores/hand';
import { CardGrid } from '../card/card-grid';
import { Lantern } from '../collection/lantern';
import { Harbor } from '../harbor';
import { Avatar } from './avatar';
import { PlayArea } from './play-area';
import { selectionFeedback, SoundSwitch } from './table-sound';

// Keep the keyboard at the table when Play or Pass leaves the action row.
function focusAction(control: HTMLElement | null) {
  control?.focus({ preventScroll: true });
}

export function PracticeTable() {
  const [index, setIndex] = useState(0);
  const [completed, setCompleted] = useState(new Set<number>());
  const [selected, setSelected] = useState(new Set<string>());
  const [solved, setSolved] = useState(false);
  const [notice, setNotice] = useState('');
  const title = useRef<HTMLHeadingElement>(null);
  const lesson = lessons[index];
  const { myHand, currentCombination, rival, hint } = lesson;
  const choice = myHand.filter(card => selected.has(card.id));
  const canPlay = canPlayCards(lesson, selected);
  const play = canPlay ? detectCombination(choice) : null;
  const remaining = solved ? myHand.filter(card => !selected.has(card.id)) : myHand;
  const finished = completed.size === lessons.length;

  function visit(to: number) {
    setIndex(to);
    setSelected(new Set());
    setNotice('');
    setSolved(false);
    title.current?.focus();
    void unlockSound().then(() => playSound('card-deal'));
  }

  function toggle(ids: string[]) {
    setSelected(toggleCards(lesson, selected, ids));
    setNotice('');
    selectionFeedback();
  }

  function help() {
    if (selected.size) {
      setSelected(new Set());
      setNotice('');
    } else if (hint) {
      setSelected(new Set(hint));
      setNotice(lesson.clue);
      selectionFeedback();
    } else {
      setNotice(lesson.clue);
    }
  }

  function submit(pass: boolean) {
    if (pass && hint) {
      setNotice('You can pass in a game. Try to beat this play for practice.');
      return;
    }
    if (pass) setSelected(new Set());
    setCompleted(new Set(completed).add(index));
    setSolved(true);
    const bomb = play?.type === 'threePairBomb';
    if (!pass) vibrateCard(bomb ? 'bomb' : 'play');
    void unlockSound().then(() => playSound(pass ? 'pass' : bomb ? 'three-pair-bomb' : 'card-play'));
  }

  function next() {
    if (finished) {
      setCompleted(new Set());
      visit(0);
    } else {
      const later = lessons.findIndex((_, i) => i > index && !completed.has(i));
      visit(later < 0 ? lessons.findIndex((_, i) => !completed.has(i)) : later);
    }
  }

  function guidance() {
    if (solved) return finished ? 'All six hands complete!' : 'Hand complete!';
    if (notice) return notice;
    if (play) return combinationLabel(play) + ' · Tap Play';
    if (selected.size) return lesson.clue;
    return 'Tap or swipe to select cards.';
  }

  return (
    <main className="practice"
      onPointerDownCapture={event => { event.currentTarget.dataset.pointer = 'true'; }}
      onKeyDownCapture={event => { event.currentTarget.dataset.pointer = 'false'; }}>
      <Harbor showBoats />
      <div className="practice-board">
        <header>
          <Link href="/" replace aria-label="Back to home">‹</Link>
          <h1>Practice<span> table</span></h1>
          <div className="practice-links">
            <SoundSwitch />
            <Link href="/game/solo" onClick={() => void unlockSound()}>Solo <span aria-hidden="true">›</span></Link>
          </div>
        </header>
        <nav aria-label="Practice hands">
          {lessons.map((hand, i) => (
            <button type="button" key={hand.title} aria-current={i === index ? 'step' : undefined}
              aria-label={`Hand ${i + 1}, ${hand.title}${completed.has(i) ? ', complete' : ''}`}
              title={hand.title} onClick={() => visit(i)}>
              <Lantern lit={completed.has(i)} />
            </button>
          ))}
        </nav>
        <h2 ref={title} tabIndex={-1}>
          <span>Hand {index + 1} of {lessons.length}</span> {lesson.title}
        </h2>
        <div className="practice-coach" aria-live="polite" aria-atomic="true">
          <Avatar name={rival} mood={solved ? 'happy' : 'leading'} />
          <p><strong>{rival}</strong> {solved ? lesson.reason : lesson.prompt}</p>
        </div>
        <div className="practice-felt">
          <div className="table-rim" aria-hidden="true"><div className="felt-texture"><div className="felt-diamond" /></div></div>
          <PlayArea key={index} back="ruby" combination={solved && play ? play : currentCombination}
            leadName="Your lead" lastPlayedBy={solved && play ? 'you' : 'rival'}
            playerNames={{ you: 'Your play', rival: solved ? 'You passed' : rival + ' played' }} />
        </div>
        <div className="practice-dock">
          {remaining.length ? (
            <CardGrid key={index} cards={remaining} selectedCardIds={selected} disabled={solved}
              onToggleSelect={id => toggle([id])} onToggleRange={toggle} />
          ) : (
            <div className="practice-empty"><Avatar name="You" size="sm" mood="happy" /> You played your last card!</div>
          )}
          <p role="status">{guidance()}</p>
          {solved ? (
            <div className="practice-actions">
              <button type="button" className="btn-utility" onClick={() => finished ? next() : visit(index)}>
                {finished ? 'Start over' : 'Try again'}
              </button>
              {finished
                ? <Link ref={focusAction} className="btn-primary" href="/game/solo" onClick={() => void unlockSound()}>Play Solo</Link>
                : <button ref={focusAction} type="button" className="btn-primary" onClick={next}>Next hand ›</button>}
            </div>
          ) : (
            <div className="practice-actions">
              <button type="button" className="btn-utility" onClick={help}>{selected.size ? 'Clear' : 'Hint'}</button>
              <button type="button" className="btn-ghost" disabled={!currentCombination} onClick={() => submit(true)}>Pass</button>
              <button type="button" className="btn-primary" disabled={!canPlay} onClick={() => submit(false)}>
                {selected.size ? 'Play ' + selected.size : 'Play'}
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
