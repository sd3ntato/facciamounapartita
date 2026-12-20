const RANGE = 2 ** 32;
const TOKEN_BYTES = 16;

function below(limit: number): number {
  const ceiling = RANGE - (RANGE % limit);
  for (;;) {
    const [value] = crypto.getRandomValues(new Uint32Array(1));
    if (value === undefined) throw new Error('the random source returned nothing');
    if (value < ceiling) return value % limit;
  }
}

export function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = below(index + 1);
    const here = result[index];
    const there = result[other];
    if (here === undefined || there === undefined) throw new Error('shuffle went out of bounds');
    result[index] = there;
    result[other] = here;
  }
  return result;
}

export function token(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(TOKEN_BYTES));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{22}$/;
