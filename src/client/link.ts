import { TOKEN_PATTERN } from '../game/random.ts';
import type { GameName } from '../game/rules.ts';
import { page } from './page.ts';

const LESSON = /^#esercizi(?:-([a-z]+))?$/;

export function tableCode(): string | null {
  const code = location.hash.slice(1);
  return TOKEN_PATTERN.test(code) ? code : null;
}

export function lessonAsked(): string | null {
  const [, theme = ''] = LESSON.exec(location.hash) ?? [];
  return LESSON.test(location.hash) ? theme : null;
}

export function trialAsked(): boolean {
  return location.hash === '#prova';
}

export function openTable(game: GameName, code: string): void {
  if (game === page().game) location.hash = code;
  else location.assign(`/${game}#${code}`);
}

export function tableLink(): string {
  return location.href;
}

export function apiPath(game: GameName, path: string): string {
  return game === 'scala40' ? `/api/${path}` : `/api/${game}/${path}`;
}

function endpoint(game: GameName, path: string): string {
  const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${scheme}//${location.host}${apiPath(game, path)}`;
}

export function socketUrl(code: string): string {
  return endpoint(page().game, `tables/${code}`);
}

export function queueUrl(game: GameName): string {
  return endpoint(game, 'queue');
}
