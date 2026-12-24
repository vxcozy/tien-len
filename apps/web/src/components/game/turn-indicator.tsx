export function TurnIndicator({ playerName, isMyTurn }: { playerName: string; isMyTurn: boolean }) {
  return (
    <span role="status" className={`truncate rounded-full px-2 py-1 font-brush text-sm font-extrabold sm:px-4 sm:text-base ${isMyTurn ? 'bg-gold text-background' : 'bg-white/10 text-foreground'}`}>
      {isMyTurn ? 'Your Turn!' : `${playerName}’s turn`}
    </span>
  );
}
