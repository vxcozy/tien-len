export function TurnIndicator({ playerName, isMyTurn }: { playerName: string; isMyTurn: boolean }) {
  return (
    <span role="status" className={`truncate rounded-full px-4 py-1 font-brush text-base font-extrabold ${isMyTurn ? 'bg-gold text-background' : 'bg-white/10 text-foreground'}`}>
      {isMyTurn ? 'Your Turn!' : `${playerName}’s turn`}
    </span>
  );
}
