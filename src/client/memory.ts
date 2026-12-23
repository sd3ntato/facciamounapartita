import { type Size, sizeOf } from '../game/room.ts';
import type { Grant } from '../protocol.ts';
import { page } from './page.ts';
import { grantOf } from './shapes.ts';

const SESSION_KEY = 'scala40-session';
const NAME_KEY = 'scala40-name';

function tableKey(): string {
  return `${page().game}-table`;
}

function seatKey(code: string): string {
  return `scala40-seat-${code}`;
}

export function savedSeat(code: string): string | null {
  return localStorage.getItem(seatKey(code));
}

export function saveSeat(code: string, token: string): void {
  localStorage.setItem(seatKey(code), token);
  localStorage.setItem(tableKey(), code);
}

export function forgetSeat(code: string): void {
  localStorage.removeItem(seatKey(code));
  if (localStorage.getItem(tableKey()) === code) localStorage.removeItem(tableKey());
}

export function lastTable(): string | null {
  const code = localStorage.getItem(tableKey());
  return code !== null && savedSeat(code) !== null ? code : null;
}

function seekingKey(code: string): string {
  return `scala40-seeking-${code}`;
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
}

export function savedName(): string | null {
  return localStorage.getItem(NAME_KEY);
}

export function saveName(name: string): void {
  localStorage.setItem(NAME_KEY, name);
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
  localStorage.setItem(SESSION_KEY, JSON.stringify(grant));
}

export function forgetGrant(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function stillSaved(grant: Grant): boolean {
  return savedGrant()?.session === grant.session;
}
