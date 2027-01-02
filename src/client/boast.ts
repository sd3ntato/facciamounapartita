import { atGame, lowestWins, TITLES } from '../game/kin.ts';
import { entry } from '../game/errors.ts';
import { bondOf } from '../game/pairing.ts';
import type { Ranking } from '../ranking.ts';
import type { GameName } from '../game/rules.ts';

export interface Final {
  readonly winners: readonly number[];
  readonly points: readonly number[] | null;
}

export interface Boast {
  readonly text: string;
  readonly line: string;
  readonly big: string;
  readonly dare: string;
}

interface Words {
  readonly alone: string;
  readonly paired: string;
  readonly end: string;
  readonly dare: string;
  readonly dares: string;
}

const WON: Words = { alone: 'ho vinto', paired: 'abbiamo vinto', end: '!', dare: 'prova a battermi', dares: 'provate a batterci' };
const LOST: Words = { alone: 'ho perso', paired: 'abbiamo perso', end: '.', dare: 'vendicami tu', dares: 'vendicateci voi' };
const DRAWN: Words = { alone: 'pari', paired: 'pari', end: '.', dare: 'tu sai fare di meglio?', dares: 'voi sapete fare di meglio?' };

function capital(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function top(points: readonly number[], game: GameName): number {
  return lowestWins(game) ? Math.min(...points) : Math.max(...points);
}

function against(you: number, points: readonly number[], winners: readonly number[], game: GameName): readonly [number, number] {
  const level = winners.includes(you) ? winners : [];
  return [entry(points, you, 'points'), top(points.filter((_, seat) => !level.includes(seat) && !bondOf(game)(you, seat, points.length)), game)];
}

export function leading(points: readonly number[], game: GameName): readonly number[] {
  const best = top(points, game);
  return points.flatMap((own, seat) => own === best ? [seat] : []);
}

function wordsFor(you: number, { winners, points }: Final, game: GameName): Words {
  if (winners.length > 0) return winners.includes(you) ? WON : LOST;
  return points === null || leading(points, game).includes(you) ? DRAWN : LOST;
}

function between([own, other]: readonly [number, number]): string {
  return own < 0 || other < 0 ? `${String(own)} a ${String(other)}` : `${String(own)} – ${String(other)}`;
}

export function ofDay(day: string): string {
  const date = new Date(`${day}T12:00:00Z`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', timeZone: 'Europe/Rome' });
  return /^(?:8|11) /u.test(date) ? `dell’${date}` : `del ${date}`;
}

export function challengeBoast(game: GameName, { day, own, other, place, players }: Ranking): Boast {
  const line = `sfida ${ofDay(day)}`;
  const among = players === 1 ? '' : `, ${String(place)}° su ${String(players)}`;
  return { text: `${capital(line)} ${atGame(TITLES[game].toLowerCase())}: ${String(own)} a ${String(other)}${among}. Con le stesse carte sai fare di meglio?`, line, big: between([own, other]), dare: 'sai fare di meglio?' };
}

export function boastOf(game: GameName, you: number, paired: boolean, final: Final): Boast {
  const { points } = final;
  const words = wordsFor(you, final, game);
  const played = atGame(TITLES[game].toLowerCase());
  const space = played.indexOf(' ');
  const done = paired ? words.paired : words.alone;
  const dare = paired ? words.dares : words.dare;
  if (points === null) return { text: `${capital(`${done} ${played}${words.end}`)} ${capital(dare)}`, line: `${done} ${played.slice(0, space)}`, big: played.slice(space + 1), dare };
  const score = against(you, points, final.winners, game);
  const result = words === DRAWN ? `${done} ${played}, ${score.join(' a ')}` : `${done} ${score.join(' a ')} ${played}`;
  return { text: `${capital(`${result}${words.end}`)} ${capital(dare)}`, line: `${done} ${played}`, big: between(score), dare };
}
