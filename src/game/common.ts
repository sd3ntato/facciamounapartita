import { refuse } from './errors.ts';

interface Dealt {
  readonly dealer: number;
  readonly players: readonly unknown[];
}

interface Phased {
  readonly phase: string;
}

interface Ready {
  readonly ready: readonly number[];
}

export function same<G>(game: G): G {
  return game;
}

export function nextDealer({ dealer, players }: Dealt): number {
  return (dealer + 1) % players.length;
}

export function dealtOnce<G extends Phased>(game: G, untouched: boolean, deal: () => G): G {
  if (untouched) return game;
  refuse(game.phase !== 'scored', 'la mano non è ancora finita');
  return deal();
}

function agree<G extends Ready>(game: G, seat: number): G {
  return { ...game, ready: [...game.ready.filter(other => other !== seat), seat] };
}

function agreed({ ready }: Ready, seat: number): boolean {
  return ready.includes(seat);
}

function over({ phase }: Phased): boolean {
  return phase === 'over';
}

function unattended<G extends Phased>(game: G): G {
  return game.phase === 'scored' ? { ...game, phase: 'over' } : game;
}

function nobodyFolded(): boolean {
  return false;
}

const WATCHING = 2000;

export const COMMON = { watching: WATCHING, folded: nobodyFolded, agree, agreed, over, unattended } as const;
