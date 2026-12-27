import { best } from '../game/best.ts';
import { card, DECK } from '../game/neapolitan.ts';
import { bondOf } from '../game/pairing.ts';
import { rivalsAfter } from '../game/trick.ts';
import { beats, playable, strength, thirds, thirdsIn, WHOLE } from './cards.ts';
import type { Play } from './moves.ts';
import { holder, ledIn } from './play.ts';
import type { TableView } from './table.ts';

export interface Weights {
  readonly lead: number;
  readonly kept: readonly [number, number, number];
  readonly length: number;
}

interface Stake {
  readonly chance: number;
  readonly lying: number;
}

export const WEIGHTS: Weights = { lead: -0.09, kept: [0.62, 1.1, 1.65], length: 0.38 };
const ACE_STRENGTH = 7;
const TAKING = 0.6;
const COMING = 0.7;
const DANGER = 0.12;

const IDS = DECK.map(({ id }) => id);

function staking(table: TableView, seat: number, hand: readonly number[]): (id: number) => Stake {
  const seats = table.players.length;
  const bond = bondOf(table.game);
  const thrown = table.trick.map(({ card: id }) => id);
  const seen = new Set([...hand, ...table.gone, ...thrown]);
  const hidden = IDS.filter(id => !seen.has(id));
  const rival = table.players[(table.turn + 1) % seats]?.cards ?? 0;
  const missing = 1 - Math.min(1, rival / hidden.length);
  const rivals = rivalsAfter(table.trick, seat, seats, bond);
  const held = holder(table.trick);
  const lying = thirdsIn(thrown) + (table.stock === 0 && hand.length === 1 ? WHOLE : 0);
  const safe = (winning: number): number => (hidden.length === 0 ? 1 : missing ** hidden.filter(id => beats(id, winning)).length);
  return id => {
    const leads = held === null || beats(id, held.card);
    const ours = leads || bond(seat, held.seat, seats);
    return { chance: ours ? safe(leads ? id : held.card) ** rivals : 0, lying };
  };
}

function winning(table: TableView, seat: number, hand: readonly number[], weights: Weights): (id: number) => number {
  const stake = staking(table, seat, hand);
  return id => {
    const { chance, lying } = stake(id);
    const kept = weights.kept[strength(id) - ACE_STRENGTH] ?? 0;
    const long = table.trick.length === 0 ? weights.length * hand.filter(other => card(other).suit === card(id).suit).length : 0;
    return (2 * chance - 1) * (lying + thirds(id)) + chance * weights.lead - kept + long;
  };
}

function losing(table: TableView, seat: number, hand: readonly number[]): (id: number) => number {
  const stake = staking(table, seat, hand);
  const coming = COMING * (table.players.length - table.trick.length - 1);
  return id => {
    const { chance, lying } = stake(id);
    return (1 - chance) * thirds(id) - chance * (lying + thirds(id) + coming + TAKING) + DANGER * strength(id);
  };
}

export function decideWith(table: TableView, seat: number, weights: Weights): Play {
  const hand = table.hand ?? [];
  const weigh = table.game === 'tressette-a-perdere' ? losing(table, seat, hand) : winning(table, seat, hand, weights);
  const chosen = best(playable(hand, ledIn(table.trick)).sort((a, b) => strength(a) - strength(b)), weigh);
  if (chosen === null) throw new Error('a bot cannot play without its hand');
  return { type: 'throw', card: chosen };
}

export function decide(table: TableView, seat: number): Play {
  return decideWith(table, seat, WEIGHTS);
}
