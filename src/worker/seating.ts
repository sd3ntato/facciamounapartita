import { GameError, invalid } from '../game/errors.ts';
import { NAME_RULE, validName } from '../game/naming.ts';
import { TOKEN_PATTERN } from '../game/random.ts';

const SESSION = /^[\w-]{1,512}\.[\w-]{1,1024}\.[\w-]{1,512}$/;

export function name(value: unknown): string {
  if (typeof value !== 'string' || !validName(value)) throw new GameError(NAME_RULE);
  return value;
}

export function key(value: unknown): string {
  if (typeof value !== 'string' || !TOKEN_PATTERN.test(value)) throw invalid();
  return value;
}

export function secret(value: unknown): string | null {
  return value === null ? null : key(value);
}

export function jwt(value: unknown): string {
  if (typeof value !== 'string' || !SESSION.test(value)) throw invalid();
  return value;
}

export function session(value: unknown): string | null {
  return value === null ? null : jwt(value);
}
