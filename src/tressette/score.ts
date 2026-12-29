import { allied, bondOf, foremost, leadersOf, together } from '../game/pairing.ts';
import { thirdsIn, WHOLE } from './cards.ts';
import type { Count, Game, Player, TressetteName } from './state.ts';

export const TARGET = 21;
export const HAND_POINTS = 11;

export function gained(players: readonly Pick<Player, 'won' | 'called'>[], last: number): Count[] {
  const taken = together(players.map(({ won }) => thirdsIn(won)));
  return players.map(({ called }, seat): Count => {
    const thirds = taken[seat] ?? 0;
    const closing = allied(seat, last, players.length);
    return { thirds, last: closing, called, points: Math.floor((thirds + (closing ? WHOLE : 0)) / WHOLE) + called };
  });
}

function suffered({ players }: Game, last: number): Count[] {
  const taken = players.map(({ won }) => thirdsIn(won));
  const others = taken.reduce((total, thirds, seat) => total + (seat === last ? 0 : Math.floor(thirds / WHOLE)), 0);
  return taken.map((thirds, seat): Count => {
    const closing = seat === last;
    if (others === 0) return { thirds, last: closing, called: 0, points: closing ? 0 : HAND_POINTS };
    return { thirds, last: closing, called: 0, points: closing ? HAND_POINTS - others : Math.floor(thirds / WHOLE) };
  });
}

export function sweeper(counts: readonly Count[]): number | null {
  const seat = counts.findIndex(({ points }) => points === 0);
  return seat >= 0 && counts.every(({ points }, other) => other === seat || points === HAND_POINTS) ? seat : null;
}

function winnersIn({ quick, players }: Game, losing: boolean, name: TressetteName): number[] {
  const scores = players.map(({ score }) => score);
  const ranked = losing ? scores.map(score => -score) : scores;
  if (quick && losing) return foremost(ranked);
  return quick || Math.max(...scores) >= TARGET ? leadersOf(ranked, bondOf(name)) : [];
}

export function settle(game: Game, last: number, name: TressetteName): void {
  const losing = name === 'tressette-a-perdere';
  const counts = losing ? suffered(game, last) : gained(game.players, last);
  game.players.forEach((player, seat) => { player.score += (counts[seat]?.points ?? 0) - player.called; });
  const winners = winnersIn(game, losing, name);
  game.outcome = { counts, winners };
  game.phase = game.quick || winners.length > 0 ? 'over' : 'scored';
}
