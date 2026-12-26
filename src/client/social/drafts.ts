import { maybe, oneOf, record } from '../../fields.ts';
import { GAMES } from '../../game/kin.ts';
import type { GameName } from '../../game/rules.ts';
import { write } from './asking.ts';
import { me } from './me.ts';
import { words, nothing } from './shapes.ts';

const DRAFT_KEY = 'scala40-draft';

export interface Draft {
  readonly text: string;
  readonly game: GameName | null;
  readonly cup: string | null;
  readonly code: string | null;
}

export function savedDraft(): Draft | null {
  const saved = sessionStorage.getItem(DRAFT_KEY);
  if (saved === null) return null;
  const { text, game, cup, code } = record(JSON.parse(saved));
  return { text: words(text), game: maybe(game, value => oneOf(value, GAMES)), cup: maybe(cup, words), code: maybe(code, words) };
}

export function forgetDraft(): void {
  sessionStorage.removeItem(DRAFT_KEY);
}

export async function publish(draft: Draft): Promise<boolean> {
  if ((me()?.profile ?? null) !== null) {
    await write('post', { ...draft, parent: null }, nothing);
    return true;
  }
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  location.assign('/bacheca');
  return false;
}
