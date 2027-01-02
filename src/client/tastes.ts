import { type Taste, TASTES, type Tastes } from '../tastes.ts';

const KEYS: Readonly<Record<Taste, string>> = { italian: 'scala40-deck', french: 'scala40-french-deck', whole: 'scala40-whole-cards', theme: 'scala40-theme', language: 'language' };
const UNSENT_KEY = 'tastes-unsent';

function unsent(): Taste[] {
  const waiting = (localStorage.getItem(UNSENT_KEY) ?? '').split(' ');
  return TASTES.filter(taste => waiting.includes(taste));
}

function wait(tastes: readonly Taste[]): void {
  if (tastes.length === 0) localStorage.removeItem(UNSENT_KEY);
  else localStorage.setItem(UNSENT_KEY, tastes.join(' '));
}

export function savedTaste(taste: Taste): string {
  return localStorage.getItem(KEYS[taste]) ?? '';
}

function save(taste: Taste, value: string): void {
  if (value === '') localStorage.removeItem(KEYS[taste]);
  else localStorage.setItem(KEYS[taste], value);
}

export function chooseTaste(taste: Taste, value: string): void {
  save(taste, value);
  wait([...unsent(), taste]);
}

export function unsentTastes(): Tastes {
  return Object.fromEntries(unsent().map(taste => [taste, savedTaste(taste)]));
}

export function sentTastes(sent: Tastes): void {
  wait(unsent().filter(taste => sent[taste] !== savedTaste(taste)));
}

export function forgetUnsent(): void {
  wait([]);
}

export function followTastes(kept: Tastes): boolean {
  const waiting = unsent();
  const missing = TASTES.filter(taste => kept[taste] === undefined && savedTaste(taste) !== '');
  wait([...waiting, ...missing]);
  const moved = TASTES.filter(taste => !waiting.includes(taste) && kept[taste] !== undefined && kept[taste] !== savedTaste(taste));
  for (const taste of moved) save(taste, kept[taste] ?? '');
  return moved.length > 0;
}
