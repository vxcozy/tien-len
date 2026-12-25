type ShareTarget = { share?: Navigator['share']; clipboard: Pick<Clipboard, 'writeText'> };

export async function shareTable(origin: string, code: string, target: ShareTarget) {
  const url = new URL('/together/' + code, origin).href;
  if (target.share) {
    try {
      await target.share({ title: 'Table for Two', text: 'Meet me at Moonlit Harbor for a hand of Tiến Lên.', url });
      return { status: 'shared' } as const;
    } catch (error) {
      // Cancelling the share sheet should leave the clipboard untouched.
      if (error instanceof Error && error.name === 'AbortError') return { status: 'cancelled' } as const;
    }
  }
  try {
    await target.clipboard.writeText(url);
    return { status: 'copied' } as const;
  } catch {
    return { status: 'manual', url } as const;
  }
}
