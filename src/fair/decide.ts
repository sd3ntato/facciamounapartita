import { entry } from '../game/errors.ts';
import { shuffledAs } from '../game/random.ts';
import { RAISES } from '../stoppa/moves.ts';
import { FIGURES } from './figures.ts';
import type { Play } from './moves.ts';
import type { TableView } from './table.ts';

const MOODS = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.35, 1.5] as const;
const GLOOMY = 0.7;
const GAP = 1.6;

function moodOf(seat: number, subject: string): number {
  return entry(shuffledAs(MOODS, `${subject} ${String(seat)}`), 0, 'mood');
}

export function worthOf({ pot, stock, lot, drawn }: TableView): number {
  const unsold = stock + (lot?.seller === null ? lot.size : 0);
  return pot / (1 - unsold / FIGURES.length) / (FIGURES.length - drawn.length);
}

function sellable(table: TableView, seat: number, hand: readonly number[]): Play {
  const subject = `${hand.join()} ${String(table.drawn.length)}`;
  return moodOf(seat, subject) > GLOOMY ? { type: 'pass' } : { type: 'offer', card: entry(shuffledAs(hand, subject), 0, 'card') };
}

export function decide(table: TableView, seat: number): Play {
  const { phase, hand, lot, lots, drawn, players } = table;
  if (hand === null) throw new Error('a bot cannot play without its hand');
  if (phase === 'market') return sellable(table, seat, hand);
  if (lot === null) throw new Error('nothing is up for auction');
  const amount = lot.best?.amount ?? 0;
  const limit = Math.min(entry(players, seat, 'player').chips, Math.round(worthOf(table) * lot.size * moodOf(seat, `${String(lots)} ${String(drawn.length)} ${hand.join()}`)));
  const by = [...RAISES].reverse().find(raise => raise === 1 ? amount + raise <= limit : amount + raise * GAP <= limit);
  return by === undefined ? { type: 'pass' } : { type: 'raise', by };
}
