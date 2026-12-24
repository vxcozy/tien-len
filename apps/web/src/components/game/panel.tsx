'use client';

import { useRef, type ReactNode } from 'react';

export function Panel({ title, trigger, children }: {
  title: string;
  trigger: ReactNode;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="panel-trigger" aria-label={title} aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>{trigger}</button>
      <dialog ref={dialog} className="game-panel open:flex open:flex-col" aria-label={title}>
        <div className="mb-4 flex shrink-0 items-center justify-between gap-3">
          <h2 className="font-brush text-3xl font-extrabold text-gold">{title}</h2>
          <form method="dialog">
            <button className="btn-utility size-11 text-xl" aria-label="Close">×</button>
          </form>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain">{children}</div>
      </dialog>
    </>
  );
}
