import { handOver, handerOf } from '../game/recording.ts';
import type { Room } from '../game/room.ts';
import type { Board } from './board.ts';
import { dayOf } from './visits.ts';

const INSERT = 'INSERT INTO hands (id, day, at, game, people, bots, ended, won, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING';

export async function file<G, P, T>({ env, kind: { name, rules }, room }: Board<G, P, T>): Promise<void> {
  const { cup, daily, game, quick, recording, seats } = room;
  if (game === null || recording?.steps.some(({ by }) => by === 'person') !== true) return;
  const { id, at, start, steps } = recording;
  const handers = seats.map(handerOf);
  const winners = rules.over(game) ? rules.winners(game) : [];
  const won = winners.length === 0 ? null : winners.some(seat => handers[seat] === 'person');
  const people = handers.filter(by => by === 'person').length;
  const data = { quick, daily: daily !== null, cup: cup !== null, seats: handers, start, steps, scores: rules.scores(game) };
  try {
    await env.DB.prepare(INSERT).bind(id, dayOf(at), at, name, people, handers.find(by => by !== 'person') ?? '', handOver(rules, game) ? 1 : 0, won === null ? null : Number(won), JSON.stringify(data)).run();
  } catch (error) {
    console.error(error);
  }
}

export async function archive<G, P, T>(board: Board<G, P, T>, before: Room<G>): Promise<void> {
  const { kind: { rules }, room: { game } } = board;
  if (game === null || !handOver(rules, game) || before.game === null || handOver(rules, before.game)) return;
  await file(board);
}
