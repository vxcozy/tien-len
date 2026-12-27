'use client';

import { useRef, type ReactNode } from 'react';

export function Panel({ title, trigger, children, describedBy }: {
  title: string;
  describedBy?: string;
  trigger: ReactNode;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);
  return (
    <>
      <button type="button" className="panel-trigger" aria-label={title} aria-haspopup="dialog"
        aria-describedby={describedBy}
        onClick={event => {
          const panel = dialog.current;
          if (!panel) return;
          panel.dataset.pointer = String(event.detail > 0);
          panel.showModal();
          if (content.current) content.current.scrollTop = 0;
          panel.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
        }}>{trigger}</button>
      <dialog ref={dialog} className="game-panel harbor-sheet" aria-label={title}
        onKeyDownCapture={event => { event.currentTarget.dataset.pointer = 'false'; }}>
        <div className="menu-heading">
          <h2>{title}</h2>
          <form method="dialog">
            <button aria-label="Close">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </button>
          </form>
        </div>
        <div className="menu-content" ref={content}>{children}</div>
      </dialog>
    </>
  );
}
