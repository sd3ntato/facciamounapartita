import { forgetUnsent } from './tastes.ts';
import { type Size, sizeOf } from '../game/room.ts';
import { isGame } from '../game/kin.ts';
import type { GameName } from '../game/rules.ts';
import type { Grant } from '../protocol.ts';
import { framed } from './device.ts';
import { page } from './page.ts';
import { type Challenge, challengeOf, grantOf } from './shapes.ts';

const SESSION_KEY = 'scala40-session';
const NAME_KEY = 'scala40-name';
const LOYAL_KEY = 'scala40-loyal';
const DAY_KEY = 'scala40-day';
const PRIMER_KEY = 'scala40-primer';
const LEFT_KEY = 'scala40-left';
const SEAT_KEY = 'scala40-seat-';

function tableKey(game: GameName): string {
  return `${game}-table`;
}

function seatKey(code: string): string {
  return `${SEAT_KEY}${code}`;
}

function seats(): Storage {
  return framed() ? sessionStorage : localStorage;
}

export function savedSeat(code: string): string | null {
  return seats().getItem(seatKey(code));
}

export function seatsTaken(): number {
  return Object.keys(localStorage).filter(key => key.startsWith(SEAT_KEY)).length;
}

export function saveSeat(game: GameName, code: string, token: string): void {
  seats().setItem(seatKey(code), token);
  seats().setItem(tableKey(game), code);
}

export function forgetSeat(code: string): void {
  seats().removeItem(seatKey(code));
  if (seats().getItem(tableKey(page().game)) === code) seats().removeItem(tableKey(page().game));
}

export function lastTable(): string | null {
  const code = seats().getItem(tableKey(page().game));
  return code !== null && savedSeat(code) !== null ? code : null;
}

function seekingKey(code: string): string {
  return `scala40-seeking-${code}`;
}

function soughtKey(code: string): string {
  return `scala40-sought-${code}`;
}

export function soughtGame(code: string): GameName {
  const sought = sessionStorage.getItem(soughtKey(code)) ?? page().game;
  if (!isGame(sought)) throw new Error(`${sought} is not a game`);
  return sought;
}

export function saveSought(code: string, game: GameName): void {
  sessionStorage.setItem(soughtKey(code), game);
}

export function savedSeeking(code: string): Size | null {
  const size = sessionStorage.getItem(seekingKey(code));
  return size === null ? null : sizeOf(size);
}

export function saveSeeking(code: string, size: Size): void {
  sessionStorage.setItem(seekingKey(code), String(size));
}

export function forgetSeeking(code: string): void {
  sessionStorage.removeItem(seekingKey(code));
  sessionStorage.removeItem(soughtKey(code));
}

function challengeKey(game: GameName): string {
  return `${game}-daily`;
}

export function savedChallenge(game: GameName): Challenge | null {
  const text = localStorage.getItem(challengeKey(game));
  return text === null ? null : challengeOf(JSON.parse(text));
}

export function saveChallenge(game: GameName, challenge: Challenge): void {
  localStorage.setItem(challengeKey(game), JSON.stringify(challenge));
}

export function savedName(): string | null {
  return localStorage.getItem(NAME_KEY);
}

export function saveName(name: string): void {
  localStorage.setItem(NAME_KEY, name);
}

export function lastDay(): string | null {
  return localStorage.getItem(DAY_KEY);
}

export function saveDay(day: string): void {
  localStorage.setItem(DAY_KEY, day);
}

export function primed(): boolean {
  return localStorage.getItem(PRIMER_KEY) !== null;
}

export function savePrimed(): void {
  localStorage.setItem(PRIMER_KEY, 'yes');
}

export function loyal(): boolean {
  return localStorage.getItem(LOYAL_KEY) !== null;
}

export function saveLoyal(): void {
  localStorage.setItem(LOYAL_KEY, 'yes');
}

export function leftFrom(): string | null {
  return sessionStorage.getItem(LEFT_KEY);
}

export function saveLeft(address: string): void {
  sessionStorage.setItem(LEFT_KEY, address);
}

export function savedGrant(): Grant | null {
  const text = localStorage.getItem(SESSION_KEY);
  if (text === null) return null;
  const grant = grantOf(JSON.parse(text));
  if (grant.expires * 1000 > Date.now()) return grant;
  forgetGrant();
  return null;
}

export function saveGrant(grant: Grant): void {
  if (savedGrant() === null) forgetUnsent();
  localStorage.setItem(SESSION_KEY, JSON.stringify(grant));
}

export function forgetGrant(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function stillSaved(grant: Grant): boolean {
  return savedGrant()?.session === grant.session;
}
