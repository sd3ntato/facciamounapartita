import { GameError, invalid } from '../game/errors.ts';
import { TOKEN_PATTERN } from '../game/random.ts';

const NAME = /^[\p{L}\p{N}](?:[\p{L}\p{N} _'-]{0,14}[\p{L}\p{N}])?$/u;

export function name(value: unknown): string {
  if (typeof value !== 'string' || !NAME.test(value)) throw new GameError('il nome deve avere da 1 a 16 lettere o numeri');
  return value;
}

export function secret(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== 'string' || !TOKEN_PATTERN.test(value)) throw invalid();
  return value;
}
