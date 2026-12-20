import { token, TOKEN_PATTERN } from '../game/random.ts';

export function tableCode(): string | null {
  const code = location.hash.slice(1);
  return TOKEN_PATTERN.test(code) ? code : null;
}

export function newTable(): void {
  location.hash = token();
}

export function tableLink(): string {
  return location.href;
}

export function socketUrl(code: string): string {
  const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${scheme}//${location.host}/api/tables/${code}`;
}
