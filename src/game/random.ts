const RANGE = 2 ** 32;
const TOKEN_BYTES = 16;
const WARMING = 16;

type Source = () => number;

export type Shuffle = <T>(items: readonly T[]) => T[];

function chance(): number {
  const [value] = crypto.getRandomValues(new Uint32Array(1));
  if (value === undefined) throw new Error('the random source returned nothing');
  return value;
}

function hashed(text: string, start: number): number {
  let hash = start;
  for (const letter of text) hash = Math.imul(hash ^ (letter.codePointAt(0) ?? 0), 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return hash ^ (hash >>> 16);
}

function repeatable(seed: string): Source {
  let [a, b, c, count] = [hashed(seed, 0x811c9dc5), hashed(seed, 0x9e3779b9), hashed(seed, 0x243f6a88), 1];
  const next = (): number => {
    const value = (a + b + count) | 0;
    count = (count + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = ((c << 21) | (c >>> 11)) + value | 0;
    return value >>> 0;
  };
  for (let round = 0; round < WARMING; round += 1) next();
  return next;
}

function below(limit: number, source: Source): number {
  const ceiling = RANGE - (RANGE % limit);
  for (;;) {
    const value = source();
    if (value < ceiling) return value % limit;
  }
}

function shuffledBy<T>(items: readonly T[], source: Source): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = below(index + 1, source);
    const here = result[index];
    const there = result[other];
    if (here === undefined || there === undefined) throw new Error('shuffle went out of bounds');
    result[index] = there;
    result[other] = here;
  }
  return result;
}

export function shuffled<T>(items: readonly T[]): T[] {
  return shuffledBy(items, chance);
}

export function shuffledAs<T>(items: readonly T[], seed: string): T[] {
  return shuffledBy(items, repeatable(seed));
}

export function shufflesOf(seed: string): Shuffle {
  let round = 0;
  return items => shuffledAs(items, `${seed} ${String(round += 1)}`);
}

export function heads(): boolean {
  return chance() % 2 === 0;
}

export function token(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(TOKEN_BYTES));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{22}$/;
