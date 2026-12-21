import { TOKEN_PATTERN } from '../game/random.ts';

export function tableCode(): string | null {
  const code = location.hash.slice(1);
  return TOKEN_PATTERN.test(code) ? code : null;
}

export function openTable(code: string): void {
  location.hash = code;
}

export function tableLink(): string {
  return location.href;
}

function endpoint(path: string): string {
  const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${scheme}//${location.host}/api/${path}`;
}

export function socketUrl(code: string): string {
  return endpoint(`tables/${code}`);
}

export function queueUrl(): string {
  return endpoint('queue');
}
