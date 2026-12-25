export const defaultNote = 'Of all the hands I could hold, yours is my favorite.';
export const noteLimit = 160;

// Keep the note out of the HTTP request. Anyone with the link can still read it.
export function giftLink(origin: string, message: string) {
  const text = message.trim();
  const link = new URL('/', origin);
  link.hash = text && text !== defaultNote
    ? new URLSearchParams({ gift: text.slice(0, noteLimit) }).toString()
    : 'gift';
  return link.href;
}

export function giftNote(hash: string): string | null {
  if (!hash.startsWith('#gift=') && hash !== '#gift') return null;
  const text = new URLSearchParams(hash.slice(1)).get('gift')?.trim();
  return text && text.length <= noteLimit ? text : defaultNote;
}
