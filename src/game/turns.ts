import { entry, refuse } from './errors.ts';

interface Turning<Player> {
  readonly phase: string;
  readonly turn: number;
  readonly players: readonly Player[];
}

export function moving<Player>({ phase, turn, players }: Turning<Player>, seat: number): Player {
  refuse(phase === 'over', 'la partita è finita');
  refuse(phase === 'scored', 'la mano è finita');
  refuse(turn !== seat, 'non è il tuo turno');
  return entry(players, seat, 'player');
}

export function acting<Player>(game: Turning<Player>, seat: number, phase: 'draw' | 'play'): Player {
  const player = moving(game, seat);
  refuse(game.phase !== phase, phase === 'draw' ? 'hai già pescato' : 'prima devi pescare');
  return player;
}
