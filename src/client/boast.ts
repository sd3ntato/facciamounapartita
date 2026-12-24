import { TITLES } from '../game/kin.ts';
import { entry } from '../game/errors.ts';
import { allied } from '../game/pairing.ts';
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

function against(you: number, points: readonly number[]): readonly [number, number] {
  return [entry(points, you, 'points'), Math.max(...points.filter((_, seat) => !allied(you, seat, points.length)))];
}

export function leading(points: readonly number[]): readonly number[] {
  const most = Math.max(...points);
  return points.flatMap((own, seat) => own === most ? [seat] : []);
}

function wordsFor(you: number, { winners, points }: Final): Words {
  if (winners.length > 0) return winners.includes(you) ? WON : LOST;
  return points === null || leading(points).includes(you) ? DRAWN : LOST;
}

function between([own, other]: readonly [number, number]): string {
  return own < 0 || other < 0 ? `${String(own)} a ${String(other)}` : `${String(own)} – ${String(other)}`;
}

function dateOf(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', timeZone: 'Europe/Rome' });
}

export function challengeBoast(game: GameName, { day, own, other, place, players }: Ranking): Boast {
  const line = `sfida del ${dateOf(day)}`;
  const among = players === 1 ? '' : `, ${String(place)}° su ${String(players)}`;
  return { text: `${capital(line)} a ${TITLES[game].toLowerCase()}: ${String(own)} a ${String(other)}${among}. Con le stesse carte sai fare di meglio?`, line, big: between([own, other]), dare: 'sai fare di meglio?' };
}

export function boastOf(game: GameName, you: number, paired: boolean, final: Final): Boast {
  const { points } = final;
  const words = wordsFor(you, final);
  const title = TITLES[game].toLowerCase();
  const done = paired ? words.paired : words.alone;
  const dare = paired ? words.dares : words.dare;
  if (points === null) return { text: `${capital(`${done} a ${title}${words.end}`)} ${capital(dare)}`, line: `${done} a`, big: title, dare };
  const score = against(you, points);
  const result = words === DRAWN ? `${done} a ${title}, ${score.join(' a ')}` : `${done} ${score.join(' a ')} a ${title}`;
  return { text: `${capital(`${result}${words.end}`)} ${capital(dare)}`, line: `${done} a ${title}`, big: between(score), dare };
}
